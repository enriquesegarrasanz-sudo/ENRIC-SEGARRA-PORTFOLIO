/* Usable desde file:// y desde el servidor del museo. */
window.baseES=(()=>{
  'use strict'
  const raiz=new URL('ligera/',document.currentScript.src)
  const scripts=new Map()
  // El terreno de la entrada se solicita a la vez que el motor, únicamente
  // si se ha abierto la visita del jardín por HTTP.
  if(location.protocol!=='file:'&&/\/ligera\/Visita(?:\.html)?$/i.test(location.pathname)&&/^#(jardin|garden)$/.test(location.hash)){
    for(const id of ['patio-entrada','suelo','luz','encina','hoja','monte','sierra','corteza','caliza','atardecer','roble','reflejo','llanura']){
      const l=document.createElement('link')
      l.rel='preload';l.as='script';l.fetchPriority='low'
      l.href=new URL('naturaleza/'+id+'.js',raiz).href
      document.head.append(l)
    }
  }
  // Selección previa a la descarga. El escenario y las obras usan el mismo motor.
  const movil=matchMedia('(pointer:coarse), (max-width:760px)').matches
  const guias=movil?'pareja-movil.js?v=paso5':'pareja.js?v=paso5'
  if(/\/ligera\/Visita(?:\.html)?$/i.test(location.pathname)){
    const previo=document.createElement('link')
    previo.rel='preload';previo.as='script';previo.href=new URL(guias,raiz).href
    document.head.append(previo)
  }
  window.miniES={}
  function script(ruta){
    if(ruta.startsWith('formas/'))ruta+='?v=paso5'
    if(!scripts.has(ruta))scripts.set(ruta,new Promise((resolve,reject)=>{
      const s=document.createElement('script')
      s.src=new URL(ruta,raiz);s.onload=resolve
      s.onerror=()=>{scripts.delete(ruta);reject(Error('No se pudo leer '+ruta))}
      document.head.append(s)
    }))
    return scripts.get(ruta)
  }
  async function descomprimir(s){
    const b=Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),x=>x.charCodeAt(0))
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip')))
  }
  async function fuentes(){
    if(!window.modulosES)await script('tres.js')
    return (await descomprimir(window.modulosES)).json()
  }
  async function motor(){
    const f=await fuentes(),urls={}
    try{
      for(const nombre of ['three.core.min.js','three.module.min.js']){
        const codigo=f[nombre].replaceAll('./three.core.min.js',urls['three.core.min.js'])
        urls[nombre]=URL.createObjectURL(new Blob([codigo],{type:'text/javascript'}))
      }
      return await import(urls['three.module.min.js'])
    }finally{Object.values(urls).forEach(url=>URL.revokeObjectURL(url))}
  }
  async function forma(T,id){
    await script('formas/'+id+'.js')
    const {datos,partes,texturas}=window.miniES[id]
    const b=new DataView(await (await descomprimir(datos)).arrayBuffer())
    let cursor=0
    const grupo=new T.Group(),cargador=new T.TextureLoader()
    const mapas=texturas.map((url,i)=>cargador.loadAsync(url).then(m=>{
      if(partes.some(p=>p.tex===i))m.colorSpace=T.SRGBColorSpace
      m.flipY=false
      m.wrapS=m.wrapT=T.RepeatWrapping
      return m
    }))
    for(const p of partes){
      const g=new T.BufferGeometry(),pos=new Float32Array(p.n*3)
      for(let j=0;j<pos.length;j++,cursor+=2)pos[j]=b.getInt16(cursor,true)*p.factor/32767
      g.setAttribute('position',new T.BufferAttribute(pos,3))
      g.setAttribute('normal',new T.BufferAttribute(new Int8Array(b.buffer,cursor,pos.length),3,true))
      cursor+=pos.length
      if(p.uv){
        const uv=new Float32Array(p.n*2)
        for(let j=0;j<uv.length;j++,cursor+=p.flotante?4:2)uv[j]=p.flotante?b.getFloat32(cursor,true):b.getUint16(cursor,true)/65535
        g.setAttribute('uv',new T.BufferAttribute(uv,2))
      }
      let anterior=0
      const indice=p.n<65536?new Uint16Array(p.tri):new Uint32Array(p.tri)
      for(let j=0;j<indice.length;j++){
        let delta=0,k=0,v
        do{v=b.getUint8(cursor++);delta|=(v&127)<<k;k+=7}while(v&128)
        indice[j]=anterior+=(delta>>>1)^-(delta&1)
      }
      g.setIndex(new T.BufferAttribute(indice,1))
      const material=new T.MeshStandardMaterial({name:p.name,color:new T.Color().fromArray(p.rgb),
        metalness:p.metal,roughness:p.rug,map:p.tex<0?null:await mapas[p.tex],side:T.DoubleSide})
      if(p.normal>=0&&p.uv){
        material.normalMap=await mapas[p.normal]
        material.normalScale.set(p.relieve,-p.relieve)
      }
      if(p.rm>=0&&p.uv)material.roughnessMap=material.metalnessMap=await mapas[p.rm]
      if(p.alpha==='BLEND'){material.transparent=true;material.opacity=p.rgb[3]??1}
      if(p.alpha==='MASK')material.alphaTest=p.corte??.5
      grupo.add(new T.Mesh(g,material))
    }
    return grupo
  }
  async function personajes(T){
    if(!window.figurasES){
      try{await script(guias)}
      catch(err){if(!movil)throw err;await script('pareja.js?v=paso5')}
    }
    return window.figurasES(T)
  }
  return {script,descomprimir,fuentes,motor,forma,personajes,guias,movil}
})()
