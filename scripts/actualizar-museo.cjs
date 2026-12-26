/* Reconstruye las vistas de sala a partir de las obras y los guías del taller.
   Desde la raíz del proyecto, ejecutar node scripts/actualizar-museo.cjs [directorio del museo]. */
const path=require('node:path')
const destino=path.resolve('dist/entradas/ligera')
process.chdir(path.join(path.resolve(process.argv.slice(2).find(a=>a!=='--guias')||'../Museo-Enric-3D'),'entradas'))
const fs=require('node:fs'),z=require('node:zlib')
const sharp=require(require.resolve('sharp',{paths:[__dirname,process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules']}))
const ruta=destino+'/'
const leer=f=>fs.readFileSync(f,'utf8')
const guardar=(f,s)=>fs.writeFileSync(ruta+f,s)
const gz=b=>z.gzipSync(b,{level:9}).toString('base64')
const web=(b,w,q=76)=>sharp(b).resize({width:w,height:w,fit:'inside',withoutEnlargement:true}).webp({quality:q,effort:3}).toBuffer()
const url=b=>'data:image/webp;base64,'+b.toString('base64')
function indices(data){
 const ini=data.indexOf(10)
 const {piezas,pie,indices}=JSON.parse(data.slice(0,ini))
 let i=ini+1+piezas.reduce((s,p)=>s+p[1],0)+(pie?pie[4]**2:0)
 const grupos=[]
 for(const [j,[,n,pre,inter,lejos]] of piezas.entries()){
  let idx
  for(const size of [inter,lejos]){
   if(!size)continue
   let a=0
   idx=new Uint32Array(size)
   for(let p=0;p<size;p++){
    let inc=0,shift=0,b
    do{b=data[i++];inc|=(b&127)<<shift;shift+=7}while(b&128)
    idx[p]=a+=(inc>>>1)^-(inc&1)
    if(a<0||a>=n)throw Error('Índice fuera de rango')
   }
  }
  grupos[indices?indices[j]:j]=idx
 }
 if(i!==data.length)throw Error('Datos incompletos')
 return grupos
}
async function volumen(id){
 const b=fs.readFileSync('../obras/'+id+'.glb')
 const fin=20+b.readUInt32LE(12),d=JSON.parse(b.slice(20,fin)),start=fin+8
 const vista=i=>{const v=d.bufferViews[i],pos=start+(v.byteOffset||0);return b.subarray(pos,pos+v.byteLength)}
 const atributo=i=>{
  const a=d.accessors[i],raw=vista(a.bufferView)
  const C=({5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array})[a.componentType]
  return new C(raw.buffer,raw.byteOffset+(a.byteOffset||0),a.count*({VEC2:2,VEC3:3,SCALAR:1})[a.type])
 }
 const grupo=indices(z.gunzipSync(Buffer.from(leer('../recorrido/distancia/'+id+'.js').split('"')[3],'base64')))
 const texturas=[],usadas=new Map()
 const textura=(info,color=false)=>{
  if(!info)return -1
  const i=d.textures[info.index].source
  if(!usadas.has(i)){
   usadas.set(i,texturas.length)
   const ancho=color?(id==='esc-009'?768:384):256
   texturas.push(web(vista(d.images[i].bufferView),ancho,color?82:83).then(url))
  }
  return usadas.get(i)
 }
 const partes=[],salida=[]
 for(let j=0;j<d.meshes.length;j++){
  const p=d.meshes[j].primitives[0],a=p.attributes
  const mat=d.materials[p.material],m=mat.pbrMetallicRoughness||{},rgb=m.baseColorFactor||[1,1,1]
  const pos=atributo(a.POSITION),nm=atributo(a.NORMAL),canal=a['TEXCOORD_'+(m.baseColorTexture?.texCoord??0)],uv=canal!=null?atributo(canal):null
  const ids=grupo[j]||atributo(p.indices),mapa=new Map(),unicos=[]
  const caras=new Uint32Array(ids.length)
  for(let n=0;n<ids.length;n++){
   const k=ids[n]
   if(!mapa.has(k)){mapa.set(k,unicos.length);unicos.push(k)}
   caras[n]=mapa.get(k)
  }
  const n=unicos.length,puntos=new Int16Array(n*3),normales=new Int8Array(n*3),coords=new Float32Array(uv?n*2:0)
  const factor=Math.max(...d.accessors[a.POSITION].max.map(Math.abs),...d.accessors[a.POSITION].min.map(Math.abs))||1
  for(let i=0;i<n;i++){
   const k=unicos[i]
   for(let j=0;j<3;j++){
    puntos[3*i+j]=Math.round(32767*pos[3*k+j]/factor)
    normales[3*i+j]=Math.round(127*nm[3*k+j])
   }
   if(uv)for(let j=0;j<2;j++)coords[2*i+j]=uv[2*k+j]
  }
  const idx=Buffer.alloc(caras.length*5);let last=0,count=0
  for(const v of caras){let t=v-last;last=v;t=t<<1^t>>31;while(t>127){idx[count++]=(t&127)|128;t>>>=7}idx[count++]=t}
  const tex=textura(m.baseColorTexture,true),normal=textura(mat.normalTexture),rm=textura(m.metallicRoughnessTexture)
  partes.push({n,factor,tri:caras.length,uv:!!uv,flotante:true,tex,normal,rm,relieve:mat.normalTexture?.scale??1,rgb,alpha:mat.alphaMode,corte:mat.alphaCutoff,metal:m.metallicFactor??0,rug:m.roughnessFactor??.63,name:mat.name||id})
  salida.push(Buffer.from(puntos.buffer),Buffer.from(normales.buffer),Buffer.from(coords.buffer),idx.subarray(0,count))
 }
 guardar('formas/'+id+'.js','window.miniES["'+id+'"]='+JSON.stringify({partes,texturas:await Promise.all(texturas),datos:gz(Buffer.concat(salida))})+';')
}

// Los dos reproductores usan la misma malla en milímetros. Retraer sólo la piel
// cubierta por el cuello de la prenda, antes de calcular las normales y almacenar la geometría.
function ajustarCuello(fuente){
 const inicio=' const faces=n<65535?new Uint16Array(3*t):new Uint32Array(3*t);'
 if(fuente.includes('// Ajuste de la nuca'))return fuente
 if(fuente.split(inicio).length!==2)throw Error('Revisar el formato de la malla de Enric')
 return fuente.replace(inicio,` // Ajuste de la nuca debajo de la costura, sin desplazar la cara ni la cadena.
 if(nombre==='cuerpo_barro'){
  for(let i=0;i<xyz.length;i+=3){
   const x=xyz[i],y=xyz[i+1],z=xyz[i+2];
   const r=1-(x/70)**2-((y-1405)/51)**2;
   if(z<-48&&r>0)xyz[i+2]+=11*r*r;
  }
 }
`+inicio)
}
// El visor tiene su propio ciclo de marcha y prepara las mallas en el Worker.
// Al actualizar las figuras importar solo las piezas y los esqueletos del taller.
function importarFiguras(guias){
 const plantilla=fs.existsSync(ruta+'pareja.js')?'pareja.js':'pareja-movil.js'
 let visor=leer(ruta+plantilla)
 for(const nombre of ['Enric','Floki']){
  const marca='const guias'+nombre+'='
  const esquema=new RegExp('^'+marca+'(.+);$','m')
  const datos=guias.match(esquema)?.[1]
  if(!datos||!esquema.test(visor))throw Error('No se encuentra el modelo de '+nombre)
  const modelo=JSON.parse(datos)
  if(!modelo.piezas?.length||!modelo.orden?.length||!modelo.datos?.legs)throw Error('Figura incompleta: '+nombre)
  visor=visor.replace(esquema,()=>marca+datos+';')
 }
 return visor
}

async function actualizar(){
 const guias=leer('../taller/guias.mjs').replace(/\r/g,'')
 guardar('pareja.js',importarFiguras(guias))
 const paseo=path.resolve(destino,'../../motor/paseo.html')
 fs.writeFileSync(paseo,ajustarCuello(leer(paseo)))
 if(process.argv.includes('--guias'))return
 const ids=fs.readdirSync('../recorrido/distancia').filter(f=>/^(esc|mov)-\d{3}\.js$/.test(f))
 for(const f of ids)await volumen(f.slice(0,-3))
 console.log('Vistas actualizadas',ids.length)
}
actualizar().catch(e=>{console.error(e);process.exitCode=1})
