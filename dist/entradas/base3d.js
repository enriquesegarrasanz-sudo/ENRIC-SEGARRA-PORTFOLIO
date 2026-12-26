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
  const red=navigator.connection
  const ligeros=movil||(navigator.deviceMemory||8)<=4||red?.saveData||['slow-2g','2g','3g'].includes(red?.effectiveType)
  const guias=ligeros?'pareja-movil.js?v=paso12':'pareja.js?v=paso12'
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
  let codigoNucleo
  async function fuentes(){
    if(!window.modulosES)await script('tres.js')
    const f=await (await descomprimir(window.modulosES)).json()
    codigoNucleo=f['three.core.min.js']
    return f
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
  // Las matrices viajan al hilo de dibujo una sola vez, sin copiar sus buffers.
  function construirGuias(T,taller,piezas){
    const {mallaTaller,uvsHilos,texturaHilos}=taller(T)
    const buffers=[],mallas=[]
    const atributo=a=>{buffers.push(a.array.buffer);return [a.array,a.itemSize]}
    for(const [nombre,,,datos,,parpado,normales] of piezas){
      const g=mallaTaller(nombre,datos,parpado,normales)
      if(nombre.endsWith('_hebras'))uvsHilos(g)
      const atributos=Object.entries(g.attributes).map(([k,a])=>[k,atributo(a)])
      const gestos=Object.entries(g.morphAttributes).map(([k,l])=>[k,l.map(atributo)])
      const pesos=g.pesosPaso
      if(pesos)buffers.push(pesos.buffer)
      mallas.push({nombre,atributos,gestos,indice:atributo(g.index),esfera:g.boundingSphere,pesos})
    }
    const fibras=texturaHilos().image
    buffers.push(fibras.data.buffer)
    self.postMessage({mallas,fibras},buffers)
  }
  async function prepararGuias(T,modelos){
    if(!window.Worker||!modelos.taller)return
    let worker,url,nucleo,reloj
    const modulo=texto=>URL.createObjectURL(new Blob([texto],{type:'text/javascript'}))
    try{
      if(!codigoNucleo)await fuentes()
      // Desde disco, Edge puede bloquear el arranque de un worker de tipo
      // módulo. Un hilo clásico admite la importación dinámica del mismo núcleo.
      const local=location.protocol==='file:'
      if(!local)nucleo=modulo(codigoNucleo)
      const construir='('+construirGuias.toString()+')(T,'+modelos.taller.toString()+',e.data)'
      url=modulo(local
        ? 'self.onmessage=e=>import('+JSON.stringify('data:text/javascript;charset=utf-8,'+encodeURIComponent(codigoNucleo))+').then(T=>'+construir+').catch(err=>self.postMessage({error:err.message}))'
        : "import * as T from '"+nucleo+"';\nself.onmessage=e=>"+construir)
      worker=new Worker(url,{type:local?'classic':'module',name:'Enric y Floki'})
      const {mallas,fibras}=await new Promise((ok,fallo)=>{
        worker.onmessage=e=>e.data.error?fallo(Error(e.data.error)):ok(e.data)
        worker.onerror=e=>{e.preventDefault();fallo(Error(e.message||'Sin hilo de geometría'))}
        worker.onmessageerror=()=>fallo(Error('Malla ilegible'))
        reloj=setTimeout(()=>fallo(Error('Tiempo de preparación agotado')),15000)
        worker.postMessage(modelos.piezas)
      })
      for(const {nombre,atributos,gestos,indice,esfera,pesos} of mallas){
        const g=new T.BufferGeometry()
        for(const [k,a] of atributos)g.setAttribute(k,new T.BufferAttribute(...a))
        for(const [k,lista] of gestos)g.morphAttributes[k]=lista.map(a=>new T.BufferAttribute(...a))
        g.morphTargetsRelative=gestos.length>0
        g.setIndex(new T.BufferAttribute(...indice))
        if(pesos)g.pesosPaso=pesos
        g.boundingSphere=new T.Sphere(new T.Vector3().copy(esfera.center),esfera.radius)
        modelos.geometrias.set(nombre,g)
      }
      modelos.texturaHilos(fibras.data)
    }catch(error){
      // Si el navegador bloquea los workers, se conserva el constructor local.
      console.warn('Se prepararán los guías en la página.',error)
    }finally{
      clearTimeout(reloj)
      worker?.terminate()
      if(url)URL.revokeObjectURL(url)
      if(nucleo)URL.revokeObjectURL(nucleo)
    }
  }
  async function personajes(T){
    if(!window.figurasES){
      try{await script(guias)}
      catch(err){if(!ligeros||red?.saveData)throw err;await script('pareja.js?v=paso12')}
    }
    const modelos=window.figurasES(T)
    await prepararGuias(T,modelos)
    return modelos
  }
  return {script,descomprimir,fuentes,motor,forma,personajes,guias,movil}
})()
