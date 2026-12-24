/* Se genera desde taller/tejido.js y taller/distancias.js. */
window.acabadosDeEstudio=(THREE,traer)=>{
 const mundo={}
 function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 /* Microrrelieve común a un espacio. El desgaste se expresa en el sistema
   local de la obra, para que no se deslice al girar los móviles. */
function granoTaller(w){
 if(w.granoTaller)return w.granoTaller
 const n=256,rand=rng(84399),datos=new Uint8Array(n*n*4)
 const niveles=[4,8,16,32,64,128].map(k=>{
  const q=Float32Array.from({length:k*k},()=>rand()*2-1)
  return (i,j)=>{
   const x=i*k/n,y=j*k/n,a=Math.floor(x),b=Math.floor(y),d=(a+1)%k,e=(b+1)%k
   const fx=x-a,fy=y-b,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy)
   return (1-v)*((1-u)*q[a+b*k]+u*q[d+b*k])+v*((1-u)*q[a+e*k]+u*q[d+e*k])
  }
 })
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const p=(j*n+i)*4
  const [a,b,c,d,e,f]=niveles.map(fn=>fn(i,j)),z=2*rand()-1
  datos[p]=THREE.MathUtils.clamp(126+57*a+42*b+42*c+22*d+14*e+16*z,1,254)
  datos[p+1]=THREE.MathUtils.clamp(126+28*b+29*c+28*d+31*e+24*f+69*z,1,254)
  datos[p+2]=THREE.MathUtils.clamp(121+32*e+36*f+83*z,1,254)
  datos[p+3]=255
 }
 const map=w.granoTaller=new THREE.DataTexture(datos,n,n)
 map.wrapS=map.wrapT=THREE.RepeatWrapping
 map.generateMipmaps=true;map.anisotropy=2;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.needsUpdate=true
 return map
}
function tactoMaterial(m,id){
 // El relieve de la pieza ya está en sus UV. Evitar la segunda capa genérica.
 if(m.normalMap && m.roughnessMap)return null
 const n=m.name
 if(/cromo|hilo|cristal|luz|goma/.test(n))return null
 if(m.map){
  if(/corteza|tronco|madera|fibra|testa|disco-madera|torneada/.test(n))return [.11,.035,.16,.13]
  if(/hierro|patina|taller|acero|oxidacion|forja/.test(n))return [.13,.071,.16,.22]
  return null
 }
 if(/arena|roca|arcilla|tejar|cemento|arido/.test(n))return [.64,.041,.219,.31]
 if(/tronco|ramas|olivo|madera|corteza|sarmiento|canela/.test(n))return [.54,.113,.163,.28]
 if(/piñon|dientes|flor|plano-metal|cadena|hierro|apoyo|canto-oxidado|forja|bisagra|corona|oxidacion|oxido|gota/.test(n))return [.95,.48,.43,.32]
 if(/rosca|pavonado|acero|brunida|esmalte|tuberia|remache|llave|metal|plateada|plata|manguito|laton|zinc|muelle/.test(n))return [.42,.139,.24,.13]
 if(/espuma|corcho/.test(n))return [.24,0,.115,.22]
 if(id==='esc-051'||id==='esc-048')return [.36,.105,.211,.12]
 return [.084,0,.122,.073]
}
function texturaRelieve(shader,ruido,k){
 shader.uniforms.ruidoTaller={value:ruido}
 shader.uniforms.perfilTaller={value:new THREE.Vector4(...k)}
 const previo='varying vec3 posicionTaller; varying vec3 normalTaller;\n'
 shader.vertexShader=previo+shader.vertexShader.replace('#include <begin_vertex>',`
  #include <begin_vertex>
  posicionTaller=position;
  normalTaller=normal;
 `)
 shader.fragmentShader=previo+'uniform sampler2D ruidoTaller; uniform vec4 perfilTaller;\n'+shader.fragmentShader
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
  #include <map_fragment>
  vec3 uTaller=posicionTaller*4.86;
  vec3 kTaller=pow(abs(normalTaller),vec3(3.));
  kTaller/=max(dot(kTaller,vec3(1.)),.001);
  vec3 tonoTaller=texture2D(ruidoTaller,uTaller.xy).rgb*kTaller.z
      +texture2D(ruidoTaller,uTaller.yz).rgb*kTaller.x
      +texture2D(ruidoTaller,uTaller.zx).rgb*kTaller.y;
  float polvoTaller=1.-smoothstep(.007,.062,length(fwidth(uTaller)));
  float granoTaller=tonoTaller.x+.58*tonoTaller.y+.16*tonoTaller.z-.872;
  float oxidoTaller=smoothstep(.096,.442,granoTaller)*perfilTaller.y;
  vec3 matizTaller=vec3(1.,.876,.798);
  diffuseColor.rgb*=1.+matizTaller*granoTaller*perfilTaller.x;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.047,.015),oxidoTaller);
 `).replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  roughnessFactor=clamp(roughnessFactor+(tonoTaller.y-.5)*perfilTaller.z+.31*oxidoTaller,.075,.99);
 `).replace('#include <normal_fragment_maps>',`
  #include <normal_fragment_maps>
  vec3 dpTx=dFdx(-vViewPosition);
  vec3 dpTy=dFdy(-vViewPosition);
  float picadoTaller=.7*tonoTaller.z+.3*tonoTaller.y;
  vec3 ruidoN=normalize(dpTx+vec3(1.e-10))*dFdx(picadoTaller)+normalize(dpTy+vec3(1.e-10))*dFdy(picadoTaller);
  normal=normalize(normal-ruidoN*polvoTaller*perfilTaller.w);
 `)
}

 /* La distancia cambia los índices dibujados, nunca la malla, los UV ni las texturas.
   Los tres intervalos comparten el mismo búfer para evitar subirlo en cada cruce. */
const ajustesCargando=new Map()
async function leerAjuste(id){
 if(ajustesCargando.has(id))return ajustesCargando.get(id)
 const trabajo=(async()=>{
  await traer('recorrido/distancia/'+id+'.js')
  const k='ajuste-'+id,cadena=window.deposito[k]
  delete window.deposito[k]
  const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(cadena):Uint8Array.from(atob(cadena),c=>c.charCodeAt(0))
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
 })()
 ajustesCargando.set(id,trabajo)
 try{return await trabajo}finally{ajustesCargando.delete(id)}
}
function ensamblarAjuste(glb,datos,id,fijo=false){
 const fin=datos.indexOf(10)
 const {piezas,pie,indices}=JSON.parse(new TextDecoder().decode(datos.subarray(0,fin)))
 const mallas=new Map(),lotes=[]
 glb.scene.traverse(o=>{
  if(!o.isMesh)return
  const i=glb.parser.associations.get(o)?.meshes
  const j=i==null?piezas.findIndex(p=>p[0]===o.name):indices?indices.indexOf(i):i
  mallas.set(j,o)
 })
 let ini=fin+1
 const luces=piezas.map(([,n])=>{ini+=n;return datos.slice(ini-n,ini)})
 const mancha=pie?datos.slice(ini,ini+pie[4]*pie[4]):null
 if(mancha)ini+=mancha.length
 for(const [i,[nombre,n,pre,inter,lejos]] of piezas.entries()){
  const objeto=mallas.get(i),geo=objeto?.geometry,actual=geo?.index?.array
  if(!actual||actual.length!==pre||geo.attributes.position.count!==n)throw Error('Datos de detalle incompatibles en '+id+' / '+nombre)
  if(fijo){
   geo.setAttribute('luzLocal',new THREE.BufferAttribute(luces[i],1,true))
   continue
  }
  const union=new actual.constructor(pre+inter+lejos)
  union.set(actual)
  let pos=pre
  const spans=[[0,pre]]
  for(const tam of [inter,lejos]){
   if(!tam){spans.push(spans[spans.length-1]);continue}
   spans.push([pos,tam])
   let ant=0
   for(let j=0;j<tam;j++){
    let inc=0,shift=0,byte
    do{
     if(ini>=datos.length||shift>28)throw Error('Índice incompleto en '+id)
     byte=datos[ini++];inc|=(byte&127)<<shift;shift+=7
    }while(byte&128)
    ant+=(inc>>>1)^-(inc&1)
    if(ant<0||ant>=n)throw Error('Vértice fuera de la malla '+id)
    union[pos++]=ant
   }
  }
  lotes.push({geo,objeto,spans,union,luz:luces[i]})
 }
 if(!fijo&&ini!==datos.length)throw Error('Bloque de detalle de '+id+' incompleto')
 const tramos=[]
 for(const {geo,objeto,spans,union,luz} of lotes){
  geo.setIndex(new THREE.BufferAttribute(union,1))
  geo.setDrawRange(0,spans[0][1])
  geo.setAttribute('luzLocal',new THREE.BufferAttribute(luz,1,true))
  tramos.push([geo,spans])
  // El material se prepara al incorporarse a la escena.
 }
 return {tramos,pie,mancha}
}
function realzarMaterial(m,id,w,spot){
 if(!m?.isMeshStandardMaterial||m.userData.luzLocal)return
 m.userData.luzLocal=true
 const brillo=m.metalness>.48
 const intensidad=m.normalMap?(brillo?.97:.88):(m.map?.74:1)
 const p=tactoMaterial(m,id),grano=p?granoTaller(w):null
 m.customProgramCacheKey=()=> 'luz-local-'+Number(brillo)+'-'+intensidad+'-'+Number(!!p)+'-'+Number(!!spot)
 m.onBeforeCompile=prog=>{
  
  if(p)texturaRelieve(prog,grano,p)
  prog.vertexShader='attribute float luzLocal;varying float luzAO;\n'+prog.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n luzAO=luzLocal;')
  prog.fragmentShader='varying float luzAO;\n'+prog.fragmentShader.replace('#include <aomap_fragment>',`
   #include <aomap_fragment>
   float ao=1.-${intensidad.toFixed(2)}*(1.-sqrt(clamp(luzAO,0.,1.)));
   reflectedLight.indirectDiffuse*=.16+.84*ao;
   reflectedLight.indirectSpecular*=${brillo?'.12+.88':'.32+.68'}*ao;
   #ifdef USE_AOMAP
    // Los platos de ESC-041, 042, 043 y 045 tienen contactos subtriangulares.
    reflectedLight.directDiffuse*=.48+.52*ambientOcclusion;
    reflectedLight.directSpecular*=.40+.60*ambientOcclusion;
   #endif
   reflectedLight.directDiffuse*=.71+.29*ao;
   reflectedLight.directSpecular*=.79+.21*ao;
  `)
 }
}

 return {
  leer:leerAjuste,
  aplicar(glb,id,datos){
   const ajuste=ensamblarAjuste(glb,datos,id,true)
   glb.scene.traverse(o=>{
    if(o.isMesh&&o.geometry.hasAttribute('luzLocal'))realzarMaterial(o.material,id,mundo)
   })
   return ajuste
  }
 }
}
