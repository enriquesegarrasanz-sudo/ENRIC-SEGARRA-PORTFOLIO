/* Visor local. Solo se crea un contexto al pedir una vista 3D. */
(() => {
'use strict'
let T,renderer,loader,scene,cam,canvas,boot,wrap,current,object,focus,extent,orbit,slot,sequence=0,frame=0,cache,lights
let az,el,mag,dx,dy,distance,compare=null,acabados,principal,recorte,reflejos
let pending=0,settle=0,moving=false,reduced=false,lightOrigin=0
const modos={
 estudio:{nombre:'Estudio',angulo:-36,altura:44,foco:2.3,cielo:1.04,borde:2.1,entorno:1},
 rasante:{nombre:'Rasante',angulo:-73,altura:16,foco:3.35,cielo:.62,borde:1,entorno:.79},
 contraluz:{nombre:'Contraluz',angulo:145,altura:29,foco:4.15,cielo:.53,borde:.48,entorno:.72}
}
const luz={modo:'estudio',angulo:modos.estudio.angulo,intensidad:100}
window.deposito=Object.create(null)
const loading=new Map(),assets=new Map(),pointers=new Map()
const $=s=>document.querySelector(s),clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),D=Math.PI/180
function insert(src){
 return new Promise((ok,no)=>{
  const t=document.createElement('script')
  t.src=src;t.onload=()=>{t.remove();ok()};t.onerror=()=>{t.remove();no(Error('No se puede cargar '+src))};document.head.appendChild(t)
 })
}
function read(k){
 if(cache?.id===k)return Promise.resolve(cache.data)
 if(loading.has(k))return loading.get(k)
 const p=(async()=>{
  let bytes
  if(k==='enric-segarra'||k==='companero'){
   await insert('motor/mallas/'+k+'.js')
   const s=window.deposito[k];delete window.deposito[k]
   bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))
  }else{
   if(!/^(esc|mov)-\d{3}$/.test(k))throw Error('Referencia de obra incorrecta')
   const res=await fetch('https://raw.githubusercontent.com/enriquesegarrasanz-sudo/ENRIC-SEGARRA-PORTFOLIO/f1f3034f1bf6a0bcf0739a6aec5400b7d7f64e9c/modelos-v4/'+k+'.glb.gz')
   if(!res.ok)throw Error('Modelo '+res.status)
   bytes=await res.arrayBuffer()
  }
  const data=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(!['enric-segarra','companero'].includes(k))cache={id:k,data}
  return data
 })().finally(()=>loading.delete(k))
 loading.set(k,p)
 return p
}
function parse(raw){
 const head=new DataView(raw),end=20+head.getUint32(12,true)
 if(head.getUint32(0,true)!==0x46546c67)throw Error('Archivo GLB no válido')
 return {doc:JSON.parse(new TextDecoder().decode(raw.slice(20,end))),end}
}
function dimensions(raw,k){
 const {doc}=parse(raw),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity]
 for(const mesh of doc.meshes)for(const p of mesh.primitives){
  if((k==='mov-007'||k==='mov-008')&&doc.materials[p.material].name==='hilo')continue
  const p0=doc.accessors[p.attributes.POSITION]
  for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p0.min[i]);hi[i]=Math.max(hi[i],p0.max[i])}
 }
 const [x,y,z]=hi.map((n,i)=>n-lo[i])
 if(!(y>0))throw Error('Geometría sin altura')
 return {x,y,z}
}
function adjust(raw,k,factor){
 if(!(factor>0&&Number.isFinite(factor)))throw Error('Escala incorrecta')
 const {doc,end}=parse(raw),s=doc.scenes[doc.scene??0]
 const data=new Uint8Array(raw.slice(0)),head=new DataView(data.buffer)
 const used=new Set()
 for(const mesh of doc.meshes)for(const p of mesh.primitives){
  const ai=p.attributes.POSITION
  if(used.has(ai))continue
  used.add(ai)
  const a=doc.accessors[ai],view=doc.bufferViews[a.bufferView]
  if(a.type!=='VEC3'||a.componentType!==5126||a.sparse)throw Error('Formato distinto')
  const start=end+8+(view.byteOffset||0)+(a.byteOffset||0)
  for(let i=0;i<a.count;i++)for(let j=0;j<3;j++){
   const off=start+i*(view.byteStride||12)+4*j
   head.setFloat32(off,head.getFloat32(off,true)*factor,true)
  }
  for(const name of ['min','max'])if(a[name])a[name]=a[name].map(x=>Math.fround(x*factor))
 }
 for(const node of doc.nodes)if(node.translation)node.translation=node.translation.map(x=>Math.fround(x*factor))
 doc.nodes[s.nodes[0]].name=k+' · escala en metros'
 const json=new TextEncoder().encode(JSON.stringify(doc)),n=(json.length+3)&~3
 const dest=new Uint8Array(20+n+data.length-end),dv=new DataView(dest.buffer)
 dest.set(data.subarray(0,20));dest.fill(32,20,20+n);dest.set(json,20);dest.set(data.subarray(end),20+n)
 dv.setUint32(8,dest.length,true);dv.setUint32(12,n,true)
 return dest
}
function dispose(obj){
 const set=new Set()
 obj.traverse(o=>{
  if(o.geometry)set.add(o.geometry)
  if(o.material)for(const m of [].concat(o.material)){
   set.add(m)
   for(const v of Object.values(m))if(v?.isTexture&&v!==reflejos)set.add(v)
  }
 })
 for(const r of set){if(r.isTexture)r.image?.close?.();r.dispose()}
}
async function estudioHDR(gen){
 // Radiancia lineal, con exponente por téxel para conservar el brillo de las ventanas.
 await insert('motor/luz-estudio.js')
 const src=window.luzDeTaller
 delete window.luzDeTaller
 const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(src):Uint8Array.from(atob(src),c=>c.charCodeAt(0))
 const raw=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 if(raw.byteLength!==1024*512*4)throw Error('Mapa de luz incompleto')
 const rgb=new Uint8Array(raw),datos=new Uint16Array(rgb.length),half=T.DataUtils.toHalfFloat
 for(let i=0;i<rgb.length;i+=4){
  const q=(2**(rgb[i+3]-128))/255
  for(let j=0;j<3;j++)datos[i+j]=half(rgb[i+j]*q)
  datos[i+3]=0x3c00
 }
 const luz=new T.DataTexture(datos,1024,512,T.RGBAFormat,T.HalfFloatType)
 luz.mapping=T.EquirectangularReflectionMapping
 luz.magFilter=luz.minFilter=T.LinearFilter
 luz.needsUpdate=true
 try{return gen.fromEquirectangular(luz).texture}finally{luz.dispose()}
}
async function initialize(){
 await insert('motor/tres.js')
 const imports={}
 for(const [name,src] of Object.entries(window.fuentes)){
  let text=src
  for(const [n,p] of Object.entries(imports))text=text.replaceAll('./'+n,p)
  imports[name]=URL.createObjectURL(new Blob([text],{type:'text/javascript'}))
 }
 delete window.fuentes
 const [three,L]=await Promise.all([import(imports['three.module.min.js']),import(imports['GLTFLoader.js'])])
 T=three;loader=new L.GLTFLoader()
 acabados=window.acabadosDeEstudio?.(T,insert)
 Object.values(imports).forEach(p=>URL.revokeObjectURL(p))
 canvas=document.createElement('canvas')
 renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.setClearColor(0,0)
 renderer.toneMapping=T.NeutralToneMapping??T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.07
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 scene=new T.Scene();cam=new T.PerspectiveCamera(32,1,.008,80)
 const main=new T.DirectionalLight(0xfff0de,1.9);main.position.set(-2.3,3.8,3.2)
 const rim=new T.DirectionalLight(0xe4efff,2.1);rim.position.set(1,2,-3)
 lights=new T.HemisphereLight(0xfffaf0,0xe2dbd0,1.44)
 principal=main;recorte=rim
 main.castShadow=true;main.shadow.mapSize.set(1536,1536)
 scene.add(main.target,main,rim,lights)
 const env=new T.Scene();env.background=new T.Color(.35,.34,.31)
 for(const [x,y,z,w,h,power] of [[-3,1,1,3,5,2.3],[2,2,-2,2,4,1.55],[0,4,0,3,4,1.9]]){
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(power,power,power)}))
  o.position.set(x,y,z);o.lookAt(0,0,0);env.add(o)
 }
 const gen=new T.PMREMGenerator(renderer)
 scene.environment=gen.fromScene(env,.04).texture;scene.environmentIntensity=.56
 try{reflejos=await estudioHDR(gen)}
 catch(e){console.warn('Se usará la luz de sala',e);reflejos=scene.environment}
 gen.dispose();dispose(env)
 controls()
 const ob=new ResizeObserver(()=>{
  if(!wrap?.isConnected||wrap.hidden)return
  if(compare||wrap.clientWidth!==canvas.clientWidth||wrap.clientHeight!==canvas.clientHeight)schedule()
 })
 slot=ob
 canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;draw()})
}
function rawBounds(obj,k){
 obj.updateMatrixWorld(true)
 const box=new T.Box3()
 obj.traverse(o=>{
  if(!o.isMesh||((k==='mov-007'||k==='mov-008')&&o.material.name==='hilo'))return
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))
 })
 return box
}
function contactShade(group,box){
 const size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
 const side=Math.max(size.x,size.z)*1.62+size.y*.18
 const n=192,field=new Uint8ClampedArray(n*n),p=new T.Vector3()
 group.traverse(o=>{
  if(!o.isMesh)return
  const attr=o.geometry.getAttribute('position'),index=o.geometry.getIndex()
  const pts=new Float32Array(attr.count*3)
  for(let i=0;i<attr.count;i++){
   p.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld)
   const z=(p.y-box.min.y)/size.y
   const x=(p.x-center.x)/side+.5,y=(p.z-center.z)/side+.5
   pts[i*3]=x*n;pts[i*3+1]=y*n;pts[i*3+2]=Math.exp(-z*16)
  }
  for(let j=0;j<(index?index.count:attr.count);j+=3){
   const a=3*(index?index.getX(j):j),b=3*(index?index.getX(j+1):j+1),c=3*(index?index.getX(j+2):j+2)
   const az=pts[a+2],bz=pts[b+2],cz=pts[c+2]
   if(Math.max(az,bz,cz)<.03)continue
   const x=pts[a],y=pts[a+1],u=pts[b]-x,v=pts[b+1]-y,l=pts[c]-x,h=pts[c+1]-y
   const det=u*h-l*v
   if(Math.abs(det)<.00001)continue
   const right=Math.ceil(x+Math.max(0,u,l)),bottom=Math.ceil(y+Math.max(0,v,h))
   for(let r=Math.floor(y+Math.min(0,v,h));r<=bottom;r++)for(let q=Math.floor(x+Math.min(0,u,l));q<=right;q++){
    const d=((q-x)*h-(r-y)*l)/det,e=((r-y)*u-(q-x)*v)/det
    if(d>=0&&e>=0&&e+d<=1)field[r*n+q]=Math.max(field[r*n+q],(az*(1-d-e)+d*bz+e*cz)*255)
   }
  }
 })
 const data=document.createElement('canvas'),result=document.createElement('canvas')
 data.width=data.height=result.width=result.height=n
 const raster=data.getContext('2d'),g=result.getContext('2d'),img=raster.createImageData(n,n)
 field.forEach((v,i)=>{img.data[i*4+3]=v})
 raster.putImageData(img,0,0)
 for(const [blur,power] of [[11,.41],[4,.34],[1.45,.29]]){
  g.filter='blur('+blur+'px)';g.globalAlpha=power;g.drawImage(data,0,0)
 }
 const map=new T.CanvasTexture(result)
 const floor=new T.Mesh(new T.PlaneGeometry(side,side),new T.MeshBasicMaterial({map,transparent:true,opacity:.91,depthWrite:false,polygonOffset:true,polygonOffsetFactor:2}))
 floor.position.set(center.x,box.min.y-size.y*.0003,center.z)
 floor.rotation.x=-Math.PI*.5;group.add(floor)
}
function sombraAlPie(root,box,{pie,mancha}){
 const [x,z,l,h,res]=pie
 const a=new Uint8Array(res*res*4)
 for(let i=0;i<mancha.length;i++)a[4*i+3]=mancha[i]
 const map=new T.DataTexture(a,res,res)
 map.flipY=true;map.generateMipmaps=true;map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true
 const floor=new T.Mesh(new T.PlaneGeometry(l,l),new T.MeshBasicMaterial({map,transparent:true,opacity:.86,depthWrite:false}))
 floor.position.set(x,h-.0003*(box.max.y-box.min.y),z)
 floor.rotation.x=-Math.PI*.5;root.add(floor)
}
// El contacto conserva los detalles de la base. La proyección más amplia
// aprovecha el mismo mapa de sombras del foco y se desvanece en el fondo.
function sombraProyectada(root,box){
 const lado=box.getSize(new T.Vector3()).length()*2.5
 const material=new T.ShadowMaterial({opacity:.2,color:0x282320,depthWrite:false})
 material.onBeforeCompile=shader=>{
  const coord='varying vec2 plano;\n'
  shader.vertexShader=coord+shader.vertexShader.replace('void main() {','void main() { plano=uv-.5;')
  const sombra=T.ShaderChunk.shadowmask_pars_fragment.replace('directionalLightShadow.shadowRadius',
   '(directionalLightShadow.shadowRadius+14.*smoothstep(.035,.31,length(plano)))')
  shader.fragmentShader=coord+shader.fragmentShader.replace('#include <shadowmask_pars_fragment>',sombra)
   .replace('#include <tonemapping_fragment>',`
   gl_FragColor.a*=1.-smoothstep(.055,.455,length(plano));
   #include <tonemapping_fragment>
  `)
 }
 const suelo=new T.Mesh(new T.PlaneGeometry(lado,lado),material)
 suelo.receiveShadow=true
 box.getCenter(suelo.position);suelo.position.y=box.min.y-.0005*lado
 suelo.rotation.x=-Math.PI*.5;root.add(suelo)
 return suelo
}
function curvaEstudio(m){
 // Aprovechar la visibilidad ya calculada para la luz principal. La ventana
 // y el foco son parcialmente coincidentes, sobre todo en caras horizontales.
 const conMetal=Math.max(.08,Math.min(.94,m.metalness))
 // Conservar detalle en las sombras de las pátinas oscuras. El hombro
 // neutro comprime el brillo de la piedra y el reflejo del acero.
 const previo=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-estudio-'+conMetal.toFixed(2)
 m.onBeforeCompile=function(shader,gl){
  previo.call(this,shader,gl)
  const luces=T.ShaderChunk.lights_fragment_begin.replace(
   /directLight\.color \*= ([^;]*directionalShadowMap\[[^;]*);/,
   'ventanaVisible=$1; directLight.color*=ventanaVisible;')
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <lights_fragment_begin>','float ventanaVisible=1.;\n'+luces)
   .replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    #if defined(USE_SHADOWMAP) && ( NUM_DIR_LIGHT_SHADOWS > 0 )
     float oclusionTaller=(1.-ventanaVisible)*smoothstep(-.18,.54,dot(normal,directionalLights[0].direction));
     reflectedLight.indirectSpecular*=1.-${(.13+.31*conMetal).toFixed(3)}*oclusionTaller;
     reflectedLight.indirectDiffuse*=1.-.15*oclusionTaller;
    #endif
   `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>',`
   #ifdef TONE_MAPPING
    vec3 directo=gl_FragColor.rgb*toneMappingExposure;
    float pico=max(directo.r,max(directo.g,directo.b));
    gl_FragColor.rgb=mix(directo,toneMapping(gl_FragColor.rgb),smoothstep(.045,.76,pico));
   #endif
  `)
 }
}
async function build(w,token,raw){
 let root=new T.Group(),mixers=[],ajuste=null,suelo=null
 const ventanas=new Map()
 const keys=w.guide?['enric-segarra','companero']:[w.id]
 for(let j=0;j<keys.length;j++){
  const k=keys[j],data=raw??await read(k)
  if(token!==sequence){dispose(root);return null}
  const [doc,luz]=await Promise.all([loader.parseAsync(data,''),!w.guide&&acabados?acabados.leer(k).catch(()=>null):null])
  const part=doc.scene
  part.traverse(o=>{
   if(!o.isMesh)return
   const m=o.material;m.side=T.DoubleSide
    o.castShadow=o.receiveShadow=!w.guide&&m.name!=='hilo'
   if(k==='esc-012'&&!m.roughnessMap){m.metalness=.42;m.roughness=.56}
   if(['esc-009','esc-010','esc-013','esc-014'].includes(k)){m.color.setRGB(.86,.82,.77);if(!m.roughnessMap)m.roughness=.57}
   if(m.name==='muelle'&&!m.roughnessMap){m.metalness=.73;m.roughness=.38;m.color.setRGB(.24,.26,.27)}
   if(m.name==='hilo'){m.transparent=true;m.opacity=.6;m.depthWrite=false}
   if(k==='mov-002'&&m.map&&(m.userData.fotografia||!m.normalMap))m.color.setRGB(2.07,1.92,1.83)
   if(k==='esc-008')m.color.setRGB(1.3,1.22,1.16)
   if(m.map)m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
   if(!w.guide&&m.roughnessMap){
    m.envMap=reflejos
    m.envMapIntensity=(m.metalness>.38||m.name==='botella')?.78:.395
    ventanas.set(m,m.envMapIntensity)
   }
   for(const mapa of [m.normalMap,m.roughnessMap])if(mapa)mapa.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  })
  if(luz)ajuste=acabados.aplicar(doc,k,luz)
  if(!w.guide){
   const materiales=new Set()
   part.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial)materiales.add(o.material)})
   for(const m of materiales)curvaEstudio(m)
  }
  if(w.guide){
   const rig=new T.Group()
   rig.position.set(j?.38:-.335,0,j?.083:0);rig.rotation.y=(j?-27:9)*D
   rig.add(part);root.add(rig)
   mixers.push({mixer:new T.AnimationMixer(part),clips:doc.animations})
  }else root.add(part)
 }
 if(token!==sequence){dispose(root);return null}
 const box=rawBounds(root,w.id)
 if(!w.air){
  if(ajuste?.pie)sombraAlPie(root,box,ajuste)
  else contactShade(root,box)
  if(!w.guide)suelo=sombraProyectada(root,box)
 }
 return {root,mixers,box,suelo,ventanas}
}
function orientarLuz(){
 if(!current||current.guide)return
 const modo=modos[luz.modo],intensidad=luz.intensidad/100
 const giro=lightOrigin+luz.angulo*D,altura=modo.altura*D,delta=giro-modos.estudio.angulo*D
 const radio=Math.max(.01,.5*extent.length())
 const {ventanas,suelo}=assets.get(current.id)
 principal.position.set(Math.sin(giro)*Math.cos(altura),Math.sin(altura),Math.cos(giro)*Math.cos(altura)).multiplyScalar(3.1*radio).add(focus)
 recorte.position.set(1,2,-3).applyAxisAngle(T.Object3D.DEFAULT_UP,delta)
 principal.intensity=modo.foco*intensidad
 recorte.intensity=modo.borde*Math.sqrt(intensidad)
 lights.intensity=modo.cielo*Math.sqrt(intensidad)
 const ambiente=modo.entorno*Math.sqrt(intensidad)
 scene.environmentRotation.y=delta
 scene.environmentIntensity=.56*ambiente
 for(const [m,potencia] of ventanas){
  m.envMapRotation.y=delta
  m.envMapIntensity=potencia*ambiente
 }
 if(suelo)suelo.material.opacity=.165*Math.sqrt(intensidad)
}
function panelLuz(panel){
 panel.innerHTML=`
  <div class="luz-modos">
   <span>Luz 3D</span>
   <div role="group" aria-label="Tipo de luz">
    ${Object.entries(modos).map(([id,m])=>`<button type="button" data-luz="${id}">${m.nombre}</button>`).join('')}
   </div>
  </div>
  <label>Dirección <input type="range" min="-180" max="180" step="1" name="angulo"><span></span></label>
  <label>Intensidad <input type="range" min="25" max="175" step="1" name="intensidad"><span></span></label>`
 const botones=panel.querySelectorAll('button'),rangos=panel.querySelectorAll('input')
 function actualizar(){
  for(const b of botones)b.setAttribute('aria-pressed',String(b.dataset.luz===luz.modo))
  for(const input of rangos){
   const unidad=input.name==='angulo'?'°':' %'
   input.value=luz[input.name]
   input.nextElementSibling.textContent=input.value+unidad
   input.setAttribute('aria-valuetext',input.value+unidad)
  }
 }
 for(const b of botones)b.onclick=()=>{
  luz.modo=b.dataset.luz
  luz.angulo=modos[luz.modo].angulo
  luz.intensidad=100
  lightOrigin=compare?Math.atan2(compare.p[0]-focus.x,compare.p[2]-focus.z):az
  actualizar();orientarLuz();renderer.shadowMap.needsUpdate=true;schedule()
 }
 for(const input of rangos)input.oninput=()=>{
  luz[input.name]=input.valueAsNumber
  actualizar();orientarLuz()
  if(input.name==='angulo')renderer.shadowMap.needsUpdate=true
  schedule(true)
 }
 actualizar()
 panel.hidden=false
}
// Los eventos de rueda, lápiz y tacto pueden superar la frecuencia de la
// pantalla. Consolidarlos evita enviar dibujos intermedios a la GPU.
function schedule(interaction=false){
 if(interaction){
  moving=true
  clearTimeout(settle)
  settle=setTimeout(()=>{moving=false;if(reduced)schedule()},170)
 }
 if(!pending)pending=requestAnimationFrame(()=>{pending=0;draw()})
}
function draw(){
 if(!current||!wrap||wrap.hidden||!wrap.isConnected)return
 const W=wrap.clientWidth,H=wrap.clientHeight
 if(!(W>0&&H>0))return
 const aspect=compare?.asp||2/3
 const w=compare?Math.min(W,Math.round(H*aspect)):W,h=compare?Math.min(H,Math.round(w/aspect)):H
 canvas.style.width=w+'px';canvas.style.height=h+'px'
 const detalle=Math.min(Math.max(1.25,devicePixelRatio),2.5,Math.sqrt(3100000/(w*h)))
 const pix=moving?Math.min(detalle,Math.sqrt(900000/(w*h))):detalle
 reduced=pix<detalle
 if(canvas.width!==Math.floor(w*pix)||canvas.height!==Math.floor(h*pix))renderer.setDrawingBufferSize(w,h,pix)
 cam.aspect=w/h
 if(compare){
  const box=$('#compare'),r=compare.R
  box.style.width=w+'px';box.style.height=h+'px'
  cam.fov=compare.fov;cam.position.set(...compare.p)
  cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...r[0]),new T.Vector3(...r[1]).negate(),new T.Vector3(...r[2]).negate()))
  cam.clearViewOffset()
  if(compare.shift)cam.setViewOffset(w,h,-w*compare.shift[0],-h*compare.shift[1],w,h)
 }else{
  cam.fov=32
  const tan=Math.tan(cam.fov*D/2)
  const width=Math.hypot(extent.x,extent.z)
  const span=Math.max(extent.y,width/Math.max(.5,cam.aspect))
  distance=(span/(tan*1.72)+width*.28)
  cam.position.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(distance).add(focus)
  cam.lookAt(focus)
  cam.setViewOffset(w*mag,h*mag,(mag-1)*w/2-dx,(mag-1)*h/2-dy,w,h)
 }
 cam.updateProjectionMatrix();renderer.render(scene,cam)
}
function reset(initial=false){
 if(!current)return
 const w=current
 az=(w.front+({'mov-002':43,'mov-003':54,'mov-006':13,'mov-007':-14,'mov-009':32,'mov-015':12,'esc-012':12}[w.id]||0))*D
 el=w.id==='mov-015'?-.255:w.air?-.026:w.guide?.062:.125
 // Cuando se conoce la dirección de la toma, la comparación arranca en esa cara.
 // Se conserva la órbita libre alrededor del centro y se puede volver con «Centrar».
 if(w.direccionFoto){
  const [x,y,z]=w.direccionFoto
  az=Math.atan2(-x,-z);el=Math.asin(clamp(-y,-1,1))
 }
 if(initial&&!w.guide){
  lightOrigin=compare?Math.atan2(compare.p[0]-focus.x,compare.p[2]-focus.z):az
  orientarLuz()
 }
 mag=1;dx=0;dy=0;draw()
}
function rotate(x,y){
 if(compare)return
 az+=x;el=clamp(el+y,-1.47,1.47);schedule(true)
}
function pan(x,y){
 dx=clamp(dx+x,(1-mag)*wrap.clientWidth*.53,(mag-1)*wrap.clientWidth*.53)
 dy=clamp(dy+y,(1-mag)*wrap.clientHeight*.53,(mag-1)*wrap.clientHeight*.53)
}
function zoom(f,x=0,y=0){
 if(!wrap||compare)return
 const prev=mag
 mag=clamp(mag*f,.68,5.6)
 if(mag<=1){dx=0;dy=0}else pan((dx-x)*(mag/prev-1),(dy-y)*(mag/prev-1))
 schedule(true)
}
function controls(){
 const dist=()=>{const [a,b]=pointers.values();return a&&b?Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])):0}
 const local=(x,y)=>{const rect=canvas.getBoundingClientRect();return [x-rect.left-rect.width*.5,y-rect.top-rect.height*.5]}
 canvas.onpointerdown=e=>{
  if(compare)return
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])
 }
 canvas.onpointermove=e=>{
  const p=pointers.get(e.pointerId)
  if(!p||compare)return
  const old=dist(),x=e.clientX-p[0],y=e.clientY-p[1]
  pointers.set(e.pointerId,[e.clientX,e.clientY])
  if(pointers.size===2){
   const [a,b]=pointers.values()
   if(mag>1)pan(x*.5,y*.5)
   zoom(dist()/old,...local((a[0]+b[0])*.5,(a[1]+b[1])*.5))
  }else if(mag>1.1&&(e.shiftKey||e.buttons===2)){pan(x,y);schedule(true)}
  else rotate(-x*.0072/Math.sqrt(mag),y*.0072/Math.sqrt(mag))
 }
 canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId)
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onwheel=e=>{
  if(compare||document.activeElement!==canvas||e.ctrlKey)return
  e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-160,160)*.00165),...local(e.clientX,e.clientY))
 }
 canvas.onkeydown=e=>{
  if(compare)return
  const xy={ArrowRight:[-.135,0],ArrowLeft:[.135,0],ArrowUp:[0,.13],ArrowDown:[0,-.13]}[e.key]
  if(xy){
   e.preventDefault()
   if(mag>1&&e.shiftKey){pan(xy[0]*220,xy[1]*220);schedule(true)}else rotate(...xy)
  }
  if(e.key==='Home'){e.preventDefault();reset()}
  if(e.key==='+'||e.key==='=')zoom(1.18)
  if(e.key==='-')zoom(1/1.18)
 }
}
function gesture(name){
 if(!current?.guide)return
 cancelAnimationFrame(frame)
 const names={wave:['Saludar','Reposo'],pet:['Acariciar','Caricia'],present:['Presentar','Reposo'],listen:['Reposo','Escuchar']}[name]
 const {mixers}=assets.get(current.id)
 mixers.forEach(({mixer,clips},i)=>{
  mixer.stopAllAction()
  const act=mixer.clipAction(clips.find(c=>c.name===names[i]))
  act.reset().setLoop(T.LoopOnce,1);act.clampWhenFinished=true;act.play()
 })
 const start=performance.now(),quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
 function tick(t){
  if(!current?.guide)return
  const u=quiet?1.18:Math.min(3.2,(t-start)/1000)
  mixers.forEach(({mixer})=>mixer.setTime(u));draw()
  if(!quiet&&u<3.2)frame=requestAnimationFrame(tick)
 }
 tick(start)
}
function pause(){
 sequence++;cancelAnimationFrame(frame);pointers.clear()
 cancelAnimationFrame(pending);clearTimeout(settle);pending=0;moving=reduced=false
 if(slot)slot.disconnect()
 if(object)scene.remove(object)
 if(canvas)canvas.remove()
 object=current=wrap=compare=null
}
async function show(holder,w,c=null){
 pause();const token=sequence
 const [,raw]=await Promise.all([boot??=initialize(),w.guide||assets.has(w.id)?null:read(w.id)])
 if(token!==sequence)return
 let asset=assets.get(w.id)
 if(!asset){
  asset=await build(w,token,raw)
  if(token!==sequence||!asset)return
 }
 assets.delete(w.id);assets.set(w.id,asset)
 while(assets.size>2){
  const id=assets.keys().next().value
  dispose(assets.get(id).root);assets.delete(id)
 }
 wrap=holder;compare=c;current=w;object=asset.root
 if(w.guide){
  lights.intensity=1.44;principal.intensity=1.9
  recorte.intensity=2.1;recorte.position.set(1,2,-3)
  scene.environmentRotation.y=0;scene.environmentIntensity=.56
 }
 focus=asset.box.getCenter(new T.Vector3());extent=asset.box.getSize(new T.Vector3())
 // La sombra se recalcula al cambiar de pieza o desplazar la luz.
 const r=Math.max(.01,.5*extent.length()),s=principal.shadow
 principal.position.set(-2.3,3.8,3.2).normalize().multiplyScalar(3.1*r).add(focus)
 principal.target.position.copy(focus)
 Object.assign(s.camera,{near:.1*r,far:6.4*r,left:-1.08*r,right:1.08*r,bottom:-1.08*r,top:1.08*r})
 s.camera.updateProjectionMatrix();s.bias=-.00014;s.normalBias=.00125*r;s.radius=3.15
 renderer.shadowMap.needsUpdate=true
 holder.replaceChildren(canvas);scene.add(object)
 canvas.tabIndex=c?-1:0;canvas.setAttribute('role','img')
 canvas.setAttribute('aria-label',w.titulo+(c?' · Vista de comparación':' · Vista 3D. Arrastra para girar, usa más y menos para ampliar.'))
 slot.observe(holder)
 reset(true)
}
window.escultura={read,adjust,dimensions,show,reset,pause,zoom,gesture,panelLuz}
})()
