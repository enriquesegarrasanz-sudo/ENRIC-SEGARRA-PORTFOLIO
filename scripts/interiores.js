/* Se integra en el módulo de las salas de Three.js mediante ajustar-salas.cjs.
   Las coordenadas de la arquitectura están en metros. Se conservan el atlas
   de luz de Cycles, las posiciones y la planta de colisiones originales. */
const mapasInterior=new Map()
const detalleLigero=matchMedia('(pointer:coarse)').matches||(navigator.deviceMemory||8)<=4
async function mapaInterior(nombre){
 // Una fuente por textura. Three comparte la carga en GPU entre clones con
 // los mismos filtros y la libera al salir la última sala que la utiliza.
 if(!mapasInterior.has(nombre)){
  mapasInterior.set(nombre,imagenNatural(nombre,true).catch(e=>{
   mapasInterior.delete(nombre)
   throw e
  }))
 }
 const t=(await mapasInterior.get(nombre)).clone()
 t.anisotropy=window.lentoES?1:detalleLigero?2:4
 return t
}

function revestirNave(w,grupo,caliza){
 const piso=grupo.getObjectByName('suelo'),muros=grupo.getObjectByName('iluminado')
 const focos=grupo.getObjectByName('luz')
 if(!piso||!muros||!focos)return
 const madera=w.id==='drawings'||w.id==='paintings'
 const medidas=montarLucernarios(focos,piso)
 if(w.suspensiones?.length)colgarCables(grupo,w.suspensiones,medidas)
 for(const nombre of ['oscuro','bronce']){
  const pieza=grupo.getObjectByName(nombre)
  if(pieza)perfilarMetal(pieza,medidas.recinto.value)
 }
 apoyosEnSuelo(w,grupo)
 if(!caliza)return
 // El parqué y los bancos leen la misma textura.
 const roble=w.scene.getObjectByName('Bancos')?.material.map
 vestirSuperficie(w,muros,medidas,caliza,'estuco',w.id==='curvos'?roble:null)
 vestirSuperficie(w,piso,medidas,madera&&roble?roble:caliza,madera&&roble?'roble':'caliza')
}

// Los planos de luz de Blender se convierten en cajones de aluminio con
// un retorno en sombra, un bisel y un cristal difusor retranqueado.
// Se reemplaza la geometría dentro de la misma malla y la misma pasada.
function montarLucernarios(luz,piso){
 const original=luz.geometry.getAttribute('position')
 piso.geometry.computeBoundingBox()
 const {x:ancho,z:largo}=piso.geometry.boundingBox.max
 const v=[],colores=[],uv=[],indices=[]
 const punto=new THREE.Vector3(),lim=new THREE.Box3()
 // Cada volumen de la exportación tiene seis caras trianguladas.
 for(let i=0;i<original.count;i+=36){
  lim.makeEmpty()
  for(let j=i;j<i+36;j++)lim.expandByPoint(punto.fromBufferAttribute(original,j))
  const {min:a,max:b}=lim
  function contorno(margen,caida,tono){
   for(const [x,z] of [[a.x+margen,a.z+margen],[b.x-margen,a.z+margen],
     [b.x-margen,b.z-margen],[a.x+margen,b.z-margen]]){
    v.push(x,a.y-caida,z)
    colores.push(tono,tono,tono)
    uv.push(0,0)
   }
  }
  const inicio=v.length/3
  contorno(-.077,-.041,.19)
  contorno(-.077,.144,.45)
  contorno(-.066,.15,.86)
  contorno(-.038,.15,.76)
  contorno(-.032,.145,.29)
  contorno(.049,.008,.76)
  for(let k=inicio;k<v.length/3-4;k+=4){
   for(let j=0;j<4;j++){
    const u=k+j,t=k+(j+1)%4
    indices.push(u,t,t+4,t+4,u+4,u)
   }
  }
  const cara=v.length/3
  contorno(.049,.008,1)
  uv.splice(uv.length-8,8,1,1,2,1,2,2,1,2)
  indices.push(cara,cara+1,cara+2,cara+2,cara+3,cara)
 }
 const geo=new THREE.BufferGeometry()
 geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3))
 geo.setAttribute('color',new THREE.Float32BufferAttribute(colores,3))
 geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 luz.geometry.dispose()
 luz.geometry=geo
 const m=luz.material
 m.vertexColors=true
 m.onBeforeCompile=p=>{
  p.vertexShader='varying vec2 cristal;\n'+p.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\ncristal=uv;')
  p.fragmentShader='varying vec2 cristal;\n'+p.fragmentShader.replace('#include <opaque_fragment>',`
   if(cristal.x>.5){
    vec2 st=cristal-1.;
    vec2 borde=min(st,1.-st);
    float marco=min(borde.x,borde.y);
    // Filtrar el labio interior junto con las juntas del difusor. Una
    // tira de metal de 6 mm se entrecortaba al alejar la cámara.
    float ancho=max(.0001,fwidth(marco));
    float labio=(1.-smoothstep(0.,ancho+.002,marco))*min(1.,.004/ancho);
    vec2 corte=abs(fract(st*vec2(3.,2.)+.5)-.5);
    vec2 pixel=max(fwidth(st)*vec2(3.,2.),vec2(.0001));
    vec2 junta=(1.-smoothstep(vec2(.0),pixel+.004,corte))*min(vec2(1.),.008/pixel);
    float cristalBase=.96+.11*st.x-.18*exp(-marco*32.);
    outgoingLight*=vec3(.964,.986,1.)*cristalBase*(1.-.39*max(labio,max(junta.x,junta.y)));
   }
   #include <opaque_fragment>
  `)
 }
 m.customProgramCacheKey=()=> 'difusor-empotrado'
 // Dimensiones del último hueco, idénticas en todos los tramos de la nave.
 const alto=lim.min.y+.041,paso=4*largo/(original.count/36)
 return {
  recinto:{value:new THREE.Vector3(ancho,alto,largo)},
  modulo:{value:new THREE.Vector4((lim.max.x-lim.min.x)*.5,(lim.max.z-lim.min.z)*.5,
   Math.abs(lim.getCenter(punto).x),paso)}
 }
}

function perfilarMetal(obj,recinto){
 // Diferenciar las caras de los perfiles de ventana y carriles, incluso sin
 // sombras dinámicas. El color de cada triángulo se calcula una sola vez.
 const g=obj.geometry,pos=g.getAttribute('position')
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3()
 const tono=new Uint8Array(pos.count*3)
 const hierro=obj.name==='oscuro'
 // Hacer solapar el perfil inferior con el suelo para que no se vea el
 // exterior entre el rodapié y la losa al mirar de lejos.
 if(hierro)for(let i=0;i<pos.count;i++){
  if(pos.getY(i)>.051)continue
  const x=pos.getX(i),z=pos.getZ(i)
  if(Math.abs(x)>recinto.x+.01)pos.setX(i,x-Math.sign(x)*.032)
  if(Math.abs(z)>recinto.z+.01)pos.setZ(i,z-Math.sign(z)*.032)
 }
 for(let i=0;i<pos.count;i+=3){
  a.fromBufferAttribute(pos,i)
  b.fromBufferAttribute(pos,i+1).sub(a)
  c.fromBufferAttribute(pos,i+2).sub(a)
  const n=b.cross(c).normalize()
  const valor=.24+.39*Math.abs(n.x)+.20*Math.abs(n.z)+.16*n.y-.19*n.x+.11*n.z
  tono.fill(Math.round(255*valor),i*3,i*3+9)
 }
 g.setAttribute('color',new THREE.BufferAttribute(tono,3,true))
 obj.material.vertexColors=true
 obj.material.color.set(hierro?0x494b4e:0xd9b47a)
}

// Clasificar las caras sin dividir la malla ni crear materiales por viga.
// El atlas lleva por separado la losa, los perfiles transversales y las
// lamas de roble de Planos curvos. Los muros alcanzan el mismo techo.
function carasDelTecho(geo,{x,y},lamas){
 const v=geo.getAttribute('position'),tipo=new Uint8Array(v.count)
 for(let i=0;i<v.count;i+=3){
  const cota=Math.min(v.getY(i),v.getY(i+1),v.getY(i+2))
  if(cota<y-.53)continue
  const izq=Math.max(v.getX(i),v.getX(i+1),v.getX(i+2))
  const lama=lamas&&izq<4.2-x&&izq>-.02-x&&cota>y-.49
  tipo.fill(cota>y-.003?1:lama?3:2,i,i+3)
 }
 geo.setAttribute('acabado',new THREE.BufferAttribute(tipo,1))
 geo.computeVertexNormals()
}

function vestirSuperficie(w,obj,medidas,textura,tipo,lamas=null){
 const m=obj.material,previo=m.onBeforeCompile
 const piso=tipo!=='estuco',parque=tipo==='roble'
 const ligero=detalleLigero||window.lentoES
 if(!piso){
  carasDelTecho(obj.geometry,medidas.recinto.value,lamas)
  m.userData.piso=textura
 }
 m.customProgramCacheKey=()=> 'nave-'+tipo+'-'+Number(ligero)+'-'+Number(!!w.claraboya)+'-'+Number(!!lamas)
 m.onBeforeCompile=function(p,r){
  previo.call(this,p,r)
  const c=w.claraboya
  const ventana=c?new THREE.Vector2((c.low+c.up)*.5,(c.up-c.low)*.5):new THREE.Vector2(-20,0)
  Object.assign(p.uniforms,medidas,{granoSala:{value:textura},ventanaSala:{value:ventana}})
  // El recinto vecino se desplaza al abrir una puerta. Su material y sus
  // reflejos tienen que seguir en el sistema de referencia de esa sala.
  if(piso){
   // Hacer coincidir las últimas losas con los zócalos y centrar una
   // pieza entera en el eje del pasillo. El despiece se calcula por sala.
   const {x,z}=medidas.recinto.value
   const ancho=2*Math.floor(x/1.25)+1,largo=Math.round(2*z/1.25)
   p.uniforms.piezaSuelo={value:parque?new THREE.Vector2(.204,2.14):
    new THREE.Vector2(2*x/ancho,2*z/largo)}
   p.vertexShader='varying vec3 vistaLocal;\n'+p.vertexShader.replace('#include <project_vertex>',
    '#include <project_vertex>\nvistaLocal=cameraPosition-modelMatrix[3].xyz-position;')
  }else{
   if(lamas)p.uniforms.maderaLamas={value:lamas}
   p.vertexShader='attribute float acabado; varying vec4 planoCal;\n'+p.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec3 n=abs(normal);
    planoCal=vec4(n.x>.707?position.zy:n.y>.707?position.xz:position.xy,n.y,acabado);
   `)
  }
  p.fragmentShader=`
   uniform sampler2D granoSala;
   uniform vec3 recinto;
   uniform vec2 ventanaSala;
   uniform vec4 modulo;
   ${piso?'varying vec3 vistaLocal; uniform vec2 piezaSuelo;':'varying vec4 planoCal;'}
   ${lamas?'uniform sampler2D maderaLamas;':''}
   // Distancia a los cuatro lados del lucernario más próximo.
   vec2 panelSala(vec2 q){
    float z=mod(q.y+recinto.z,modulo.w)-modulo.w*.5;
    return abs(vec2(abs(q.x)-modulo.z,z))-modulo.xy;
   }
  `+p.fragmentShader.replace('#include <opaque_fragment>',(piso?acabadoPiso(parque,ligero):acabadoCal(ligero,lamas))+
   '\n#include <opaque_fragment>')
  if(piso&&w.claraboya)proyectarClaraboya(p,w,w.claraboya)
 }
}

function acabadoCal(ligero,lamas){
 return `
  // Dos tamaños de árido sin tintar la cal, las mamparas o la arcilla.
  vec2 uvCal=planoCal.xy;
  float poro=texture2D(granoSala,uvCal*1.72).g-.45;
  float aguas=texture2D(granoSala,uvCal*.241).g-.45;
  float altura=recinto.y-naveLocal.y;
  float techo=step(.5,planoCal.w);
  float grano=.35*poro+.21*aguas;
  ${ligero?'':`
   float estuco=texture2D(granoSala,uvCal.yx*4.82).g-.45;
   grano+=.39*estuco;
  `}
  vec2 margen=max(vec2(.0),recinto.xz-abs(naveLocal.xz));
  float rincon=max(margen.x,margen.y);
  float encuentro=min(margen.x,margen.y);
  float apoyo=1.-.26*exp(-alturaCarril*7.5)-.11*exp(-alturaCarril*1.77);
  float paredCal=apoyo*(1.-.23*exp(-rincon*3.2)-.18*exp(-altura*3.4));
  float viga=abs(mod(naveLocal.z+recinto.z+modulo.w*.5,modulo.w)-modulo.w*.5);
  float losa=techo*(1.-step(1.5,planoCal.w));
  float juntaViga=exp(-max(0.,viga-.106)*8.)*losa;
  float dintel=1.-.24*exp(-encuentro*2.7)*planoCal.z-.32*juntaViga;
  vec2 fuera=max(vec2(0.),panelSala(naveLocal.xz));
  float halo=exp(-1.48*length(fuera))*losa;
  float rebote=(1.-nocheSala)*(.115*exp(-abs(naveLocal.x+recinto.x)*.48)+.22*halo);
  float modelado=mix(paredCal,dintel+rebote,techo);
  // Evitar que el detalle ampliado del atlas opaque los cantos de las vigas.
  float hormigon=techo-losa;
  vec3 cantoViga=vec3(.427,.426,.407)*(.81+.24*planoCal.z+.1*exp(-abs(altura-.35)*46.));
  outgoingLight=mix(outgoingLight,diffuse*cantoViga,.91*hormigon);
  modelado*=1.-.32*hormigon*exp(-altura*8.);
  ${lamas?`
   if(planoCal.w>2.5){
    vec2 vetaLama=uvCal*vec2(.41,.89)+floor(naveLocal.z)*.193;
    outgoingLight=diffuse*texture2D(maderaLamas,vetaLama).rgb*(.43+.23*planoCal.z);
   }
  ` :''}
  outgoingLight*=modelado*(1.+grano);
  // Luz fría del patio en el dintel y rebote cálido de la tarima en el zócalo.
  float claridad=(1.-nocheSala)*exp(-abs(naveLocal.x+recinto.x)*.31);
  outgoingLight+=claridad*vec3(.032,.051,.081)*smoothstep(2.2,5.1,alturaCarril);
  outgoingLight+=vec3(.053,.030,.011)*exp(-alturaCarril*2.7)*albedoSala.g*(1.-nocheSala);
  outgoingLight+=vec3(.108,.083,.061)*halo*exp(-length(fuera)*5.)*(1.-nocheSala);
 `
}

// Las juntas y los cantos comparten la pasada del suelo. Medir la huella
// en los dos ejes antes de los saltos de tabla y de la proyección de la veta.
function acabadoPiso(parque,ligero){
 return `
  vec3 punto=naveLocal;
  vec2 q=punto.xz;
  vec2 medida=piezaSuelo;
  vec2 fila=(q+recinto.xz)/medida;
  vec2 pixel=max(fwidth(q),vec2(.0001));
  vec2 huella=pixel/medida;
  ${parque?'fila.y+=fract(floor(fila.x)*.38197)*.93;':''}
  vec2 bloque=floor(fila);
  // Semilla estable para el corte de cada pieza, sin patrones de espejo.
  vec3 semilla=fract(vec3(bloque.xyx)*vec3(.1031,.1030,.0973));
  semilla+=dot(semilla,semilla.yzx+33.33);
  vec3 corte=fract((semilla.xxy+semilla.yzz)*semilla.zyx);
  float proximidad=1.-smoothstep(.23,.89,max(huella.x,huella.y));
  // Núcleo de mortero y dos chaflanes. A distancia, una cobertura
  // mínima mantiene legible la junta hasta que las piezas convergen.
  vec2 lado=fract(fila)-.5;
  vec2 distancia=medida*(.5-abs(lado));
  float radio=${parque?'.0011':'.0026'};
  vec2 mitad=max(vec2(radio),pixel*${parque?'.39':'.52'});
  vec2 aa=.59*pixel;
  vec2 junta=1.-smoothstep(mitad-aa,mitad+aa,distancia);
  vec2 legible=1.-smoothstep(vec2(.078),vec2(.39),huella);
  vec2 cobertura=min(vec2(1.),2.*radio/pixel);
  vec2 opacidad=${parque?'vec2(.147)':'vec2(.31)'}+.218*cobertura;
  vec2 trazo=junta*opacidad*legible;
  float surco=max(trazo.x,trazo.y)*(1.+.21*nocheSala);
  vec2 bisel=1.-smoothstep(mitad,mitad+radio*2.2+aa,distancia);
  bisel=(bisel-junta)*sign(lado)*cobertura;
  float canto=dot(bisel,vec2(-.34,.16))*(1.-.52*nocheSala);
  vec2 coord=${parque?'q.yx*vec2(.49,1.08)':'q*.673'};
  vec3 trama=textureGrad(granoSala,coord+corte.xy*2.,dFdx(coord),dFdy(coord)).rgb;
  ${parque?`
   float veta=trama.g-.391;
   float tonoTabla=(corte.z-.5)*.325*proximidad;
   vec3 basePiso=vec3(1.015,.995,.972)+vec3(.84,.99,1.12)*(1.86*veta+tonoTabla);
   float rugoso=clamp(.24-.74*veta+.091*corte.x,.15,.41);
  `:`
   float veta=trama.g-.45;
   float tonoLosa=(corte.z-.5)*.226*proximidad;
   vec3 basePiso=vec3(1.094,1.061,1.011)+1.49*veta+tonoLosa;
   basePiso+=(trama-trama.g-vec3(.103,0.,-.102))*.72;
   basePiso+=vec3(.075,.0,-.077)*(corte.y-.5)*proximidad;
   ${ligero?'':`
    float fino=texture2D(granoSala,q.yx*3.47).g-.45;
    basePiso+=.46*fino;
   `}
   float rugoso=clamp(.219-.62*veta+.096*corte.x,.16,.48);
  `}
  vec2 paredSala=recinto.xz-abs(q);
  float encuentro=max(.0,min(paredSala.x,paredSala.y));
  float contacto=1.-.33*exp(-encuentro*10.)-.14*exp(-encuentro*1.72);
  outgoingLight*=clamp(basePiso,vec3(.42),vec3(1.61))*contacto;

  // Reflejo satinado de las fuentes extensas. Se intersecta el rayo reflejado
  // con el techo y la ventana reales, sin cámara secundaria ni render target.
  vec3 rayo=normalize(vec3(-vistaLocal.x,abs(vistaLocal.y),-vistaLocal.z));
  vec2 pendiente=rayo.xz/max(.028,rayo.y);
  vec2 cenital=q+pendiente*recinto.y;
  float dispersion=rugoso*(2.48+1.74*length(pendiente));
  vec2 panel=smoothstep(vec2(-dispersion),vec2(dispersion),-panelSala(cenital));
  vec2 dentro=1.-smoothstep(recinto.xz-dispersion,recinto.xz+dispersion,abs(cenital));
  float lucernario=panel.x*panel.y*dentro.x*dentro.y;
  float viaje=(q.x+recinto.x)/max(.001,-rayo.x);
  vec2 haciaVentana=vec2(rayo.y*viaje,q.y+rayo.z*viaje);
  float solapa=max(1.,viaje*rugoso*.74);
  float reflejoVidrio=1.-smoothstep(-solapa,solapa,max(abs(haciaVentana.y)-recinto.z,
    abs(haciaVentana.x-ventanaSala.x)-ventanaSala.y));
  float rasante=1.-rayo.y;
  float fresnel=.052+.43*rasante*rasante*rasante;
  vec3 frio=mix(vec3(.86,.95,1.),vec3(1.,.61,.32),luzTarde);
  float atenuacion=1.-.92*nocheSala;
  vec3 destello=frio*(.97*lucernario+1.29*reflejoVidrio)*atenuacion;
  ${ligero?'':`
   // Rebote de los conos de luz sobre el pavimento, con el regulador de la sala.
   vec2 impacto=(q+pendiente*1.67-regionFocos.xy)*regionFocos.zw;
   float puntos=texture2D(planoFocos,impacto).r;
   destello+=luzCalida*puntos*regulador*(.21+.28*nocheSala);
  `}
  float limpio=smoothstep(.04,.31,albedoSala.g)*contacto;
  outgoingLight+=destello*fresnel*limpio*clamp(1.61-2.67*rugoso,.15,1.12);
  // En perspectiva las líneas del fondo no deben dominar las del primer
  // plano, incluso cuando una junta va paralela a la dirección de la mirada.
  float contraste=mix(.50,1.,smoothstep(.043,.235,rayo.y));
  outgoingLight*=1.-surco*contraste+canto;
 `
}

// El mismo veteado del suelo se orienta a lo largo de cada tabla.
// Solo el roble en equipos de escritorio necesita la segunda capa de barniz.
function materialesBanco(madera){
 const ligero=detalleLigero||window.lentoES
 const base={map:madera,color:0xd9cfcb,vertexColors:true,roughness:.43,envMapIntensity:.91}
 const roble=ligero?new THREE.MeshStandardMaterial(base):new THREE.MeshPhysicalMaterial({
  ...base,bumpMap:madera,bumpScale:.00165,clearcoat:.22,clearcoatRoughness:.35
 })
 roble.name='Roble al aceite'
 roble.customProgramCacheKey=()=> 'roble-cortado-'+Number(ligero)
 roble.onBeforeCompile=p=>{
  p.vertexShader='varying vec3 tabla; varying float testa;\n'+p.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   float copia=0.;
   #ifdef USE_INSTANCING
    copia=float(gl_InstanceID);
   #endif
   vMapUv+=vec2(.2741,.4371)*copia;
   #ifdef USE_BUMPMAP
    vBumpMapUv=vMapUv;
   #endif
   tabla=position;
   testa=smoothstep(.70,.98,abs(normal.x))*step(.68,abs(position.x));
  `)
  p.fragmentShader='varying vec3 tabla; varying float testa;\n'+p.fragmentShader
   .replace('#include <map_fragment>',`
    // El corte de testa revela los anillos. En las caras largas la fibra
    // se curva ligeramente entre nudos, sin desplazar la silueta.
    vec2 uvMadera=vMapUv;
    uvMadera.y+=.014*sin(9.*uvMadera.x+uvMadera.y*3.1)+.0035*sin(27.*uvMadera.x);
    vec3 madera=texture2D(map,uvMadera).rgb;
    float poro=clamp(.417-madera.g,-.29,.34);
    float anillo=length(vec2(tabla.y-.315,mod(tabla.z+.105,.21)-.013))*1050.+madera.g*12.;
    float banda=sin(anillo)*max(0.,1.-.31*fwidth(anillo));
    float acabado=1.-.57*poro+(.22*banda-.21)*testa;
    diffuseColor.rgb*=madera*vec3(.967,.908,.915)*acabado;
   `)
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.52*poro+.117*testa,.26,.74);
   `)
   .replace('#include <opaque_fragment>',`
    float canto=1.-max(0.,dot(normal,normalize(vViewPosition)));
    outgoingLight+=vec3(.115,.108,.095)*canto*canto*(1.-poro)*smoothstep(.0,.3,outgoingLight.r);
    #include <opaque_fragment>
   `)
 }
 const acero=new THREE.MeshStandardMaterial({color:0x606468,vertexColors:true,metalness:.61,roughness:.395})
 acero.name='Acero pavonado'
 acero.onBeforeCompile=p=>{
  p.vertexShader='varying vec3 apoyo;\n'+p.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\napoyo=position;')
  p.fragmentShader='varying vec3 apoyo;\n'+p.fragmentShader.replace('#include <opaque_fragment>',`
   float alto=smoothstep(.012,.19,apoyo.y)*(1.-smoothstep(.22,.37,apoyo.y));
   float raso=1.-max(0.,dot(normal,normalize(vViewPosition)));
   outgoingLight*=.52+.58*alto;
   outgoingLight+=vec3(.074,.077,.081)*raso*raso*alto;
   #include <opaque_fragment>
  `)
 }
 const metal=new THREE.MeshStandardMaterial({color:0xdab888,vertexColors:true,metalness:.77,roughness:.285})
 const caucho=new THREE.MeshStandardMaterial({color:0x212022,vertexColors:true,roughness:.82})
 return {roble,acero,metal,caucho}
}

function montarBanco(b,tablero,torno,roble,acero,metal,caucho){
 const {l,d,h,g,p}=b
 const gap=.006,ancho=(d-2*gap)/3
 for(let i=-1;i<=1;i++){
  tablero(roble,[0,h-g*.5,i*(ancho+gap)],l,g,ancho,.0095,
   ['#ddc6ae','#f5ede6','#e7d4be'][i+1],.11+i*.288)
 }
 // Dos bastidores de acero con junta de neopreno y tornillos de latón.
 // La huella y la altura coinciden con la sombra de la sala de Blender.
 const y=h-g,fondo=b.lateral?.34:.546
 for(const signo of [-1,1]){
  const x=signo*p
  tablero(acero,[x,.032,0],.081,.04,fondo,.004,'#d7dadc')
  tablero(caucho,[x,.006,0],.073,.012,fondo-.012,.001,'#ffffff')
  tablero(acero,[x,y-.015,0],.097,.03,fondo+.02,.003,'#c4c6ca')
  for(const cara of [-1,1]){
   const z=cara*(fondo*.5-.043)
   tablero(acero,[x,(y+.022)*.5,z],.078,y-.082,.086,.005,'#f8f8f9')
   for(const alt of [.087,y-.066]){
    torno(metal,[x+signo*.039,alt,z],
     [[.0102,0],[.01,.0017],[.007,.0036],[.0036,.0036],[.0028,.0006]],
     8,'#faf9ef',V(signo,0,0))
   }
  }
 }
 tablero(acero,[0,y-.027,0],p*2-.094,.047,.07,.004,'#bebebe')
}

// El atlas recoge la penumbra grande de los muebles. Reforzar los primeros
// centímetros del apoyo con anillos de opacidad en una sola malla por nave.
function apoyosEnSuelo(w,grupo){
 const pos=[],tinte=[],indices=[]
 function base(x,z,ancho,fondo,angulo,fuerza){
  const c=Math.cos(angulo),s=Math.sin(angulo)
  const inicio=pos.length/3
  for(const [radio,a] of [[-.012,.64],[.006,.4],[.042,.19],[.135,.069],[.34,0]]){
   const u=ancho*.5+radio,v=fondo*.5+radio
   for(const [i,j] of [[-u,-v],[-u,v],[u,v],[u,-v]]){
    pos.push(x+i*c+j*s,.001,z+j*c-i*s)
    tinte.push(.009,.007,.006,a*fuerza)
   }
  }
  for(let k=inicio;k<pos.length/3-4;k+=4){
   for(let j=0;j<4;j++){
    const a=k+j,b=k+(j+1)%4
    indices.push(a,b,b+4,a,b+4,a+4)
   }
  }
 }
 for(const b of bancosEn(w)){
  for(const s of [-1,1])base(b.x+s*b.p,b.z,.073,.534,0,.92)
 }
 for(const t of w.tabiques||[])base(t.x,t.z,t.w-.08,w.id==='mobiles'?.215:.243,0,1.08)
 for(const obra of w.works){
  const pie=obra.anchor?.userData.plinto
  if(pie?.h>0&&pie.tipo==='blanco'){
   const {x,z}=obra.anchor.position
   base(x,z,pie.w-.024,pie.d-.024,pie.g,1.04)
  }
 }
 if(!pos.length)return
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new THREE.Float32BufferAttribute(tinte,4))
 g.setIndex(indices)
 const m=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
  toneMapped:false,side:THREE.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const capa=new THREE.Mesh(g,m)
 capa.raycast=()=>{}
 capa.name='Contacto de los apoyos'
 grupo.add(capa)
}

// El marco y el aplique siguen siendo hijos de cada obra. De este modo
// funcionan también la selección, el encuadre y el cambio a fotografía.
function addFramedMolding(parent,w,h,ancho,fondo,z,madera,laton){
 const posiciones=[],colores=[],indices=[]
 function borde(d,alto){
  const u=w*.5+d,v=h*.5+d,cota=z+alto
  return [[-u,-v,cota],[u,-v,cota],[u,v,cota],[-u,v,cota]]
 }
 let anterior=borde(ancho,-fondo*.5)
 function vuelta(d,alto,color,factor){
  const actual=borde(d,alto),t=new THREE.Color(color).multiplyScalar(factor)
  for(let i=0;i<4;i++){
   const j=(i+1)%4,k=posiciones.length/3
   posiciones.push(...anterior[i],...anterior[j],...actual[j],...actual[i])
   indices.push(k,k+1,k+2,k,k+2,k+3)
   for(let p=0;p<4;p++)colores.push(t.r,t.g,t.b)
  }
  anterior=actual
 }
 const frente=fondo*.5
 vuelta(ancho,frente-.003,madera,.84)
 vuelta(ancho-.003,frente,madera,1.24)
 vuelta(.009,frente,madera,1)
 vuelta(.006,frente-.003,madera,.68)
 vuelta(.005,frente-.001,laton||madera,1.13)
 vuelta(.002,frente-.001,laton||madera,1)
 vuelta(0,frente-.004,laton||madera,.7)
 vuelta(0,-frente,madera,.55)
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(posiciones,3))
 g.setAttribute('color',new THREE.Float32BufferAttribute(colores,3))
 g.setIndex(indices)
 g.computeVertexNormals()
 if(!materials.has('moldura-interior'))materials.set('moldura-interior',
  new THREE.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.19}))
 parent.add(new THREE.Mesh(g,materials.get('moldura-interior')))
}

// Reunir la pletina, los brazos y el tubo en un cuerpo de latón. Los aros de
// los extremos se tornean en el propio perfil. Solo la lente emite luz.
function addPictureLightSconce(parent,w,h,z=.04){
 const longitud=Math.min(.68,Math.max(.34,w*.44)),r=longitud*.5
 const y=h*.5+.099
 const pos=[],norm=[],idx=[]
 function pieza(g,x,y,z){
  const base=pos.length/3
  g.translate(x,y,z)
  pos.push(...g.attributes.position.array)
  norm.push(...g.attributes.normal.array)
  for(const i of g.index.array)idx.push(i+base)
  g.dispose()
 }
 pieza(new THREE.BoxGeometry(.14,.032,.024),0,y,z)
 for(const x of [-.045,.045]){
  pieza(new THREE.CylinderGeometry(.005,.005,.14,8,1,true).rotateX(Math.PI*.5),x,y,z+.08)
 }
 const perfil=[[0,-r],[.019,-r],[.022,-r+.003],[.022,-r+.009],[.020,-r+.011],
  [.020,r-.011],[.022,r-.009],[.022,r-.003],[.019,r],[0,r]]
 const tulipa=new THREE.LatheGeometry(perfil.map(a=>new THREE.Vector2(...a)),12)
 pieza(tulipa.rotateZ(Math.PI*.5),0,y,z+.16)
 const g=new THREE.BufferGeometry()
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3))
 g.setIndex(idx)
 parent.add(new THREE.Mesh(g,mat(0xb8975a,.32,.71)))
 if(!materials.has('lente-laton'))materials.set('lente-laton',new THREE.MeshBasicMaterial({color:0xffefc6}))
 const lente=new THREE.Mesh(boxGeo,materials.get('lente-laton'))
 lente.scale.set(longitud-.036,.003,.012)
 lente.position.set(0,y-.019,z+.158)
 parent.add(lente)
}

// El frente de la óptica es la única parte visible del cilindro de cristal.
// Cada lente exportada tiene 14 segmentos, dos tapas y un espesor de 4 mm.
function frenteLentes(datos){
 const cuerpo=40*9,cara=12*9,paso=cuerpo+cara
 if(datos.length%paso)return datos
 let j=0
 for(let i=cuerpo;i<datos.length;i+=paso){
  datos.copyWithin(j,i,i+cara)
  j+=cara
 }
 return datos.subarray(0,j)
}

// Se agrupan las fijaciones estáticas del techo. Las obras conservan su propio
// pivote, selección y animación, y no entran en estas dos mallas.
function colgarCables(grupo,lista,medidas){
 const h=medidas.recinto.value.y
 const hilo=new THREE.CylinderGeometry(.00175,.00175,1,6,1,true)
 const perfil=[[.007,-.082],[.012,-.078],[.012,-.044],[.046,-.037],[.05,-.032],[.05,0]]
 const roseta=new THREE.LatheGeometry(perfil.map(a=>new THREE.Vector2(...a)),12)
 const cables=new THREE.InstancedMesh(hilo,mat(0x858780,.4,.32),lista.length)
 const anclajes=new THREE.InstancedMesh(roseta,mat(0x767975,.36,.54),lista.length)
 const matriz=new THREE.Matrix4()
 const modulo=medidas.modulo.value
 lista.forEach(([x,y,z],i)=>{
  const panel=Math.abs(Math.abs(x)-modulo.z)<modulo.x&&
   Math.abs((z+medidas.recinto.value.z)%modulo.w-modulo.w*.5)<modulo.y
  const tope=h-(panel?.049:.001)
  cables.setMatrixAt(i,matriz.makeScale(1,tope-y,1).setPosition(x,(tope+y)*.5,z))
  anclajes.setMatrixAt(i,matriz.makeTranslation(x,tope,z))
 })
 grupo.add(cables,anclajes)
}
