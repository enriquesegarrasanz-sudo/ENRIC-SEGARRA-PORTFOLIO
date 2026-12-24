/* Usable desde file:// y desde el servidor del museo. */
window.baseES=(()=>{
  'use strict'
  const raiz=new URL('ligera/',document.currentScript.src)
  const scripts=new Map()
  // El terreno de la entrada se solicita a la vez que el motor, únicamente
  // si se ha abierto la visita del jardín por HTTP.
  if(location.protocol!=='file:'&&/\/ligera\/Visita\.html$/i.test(location.pathname)&&/^#(jardin|garden)$/.test(location.hash)){
    for(const id of ['patio-entrada','suelo','luz','encina','hoja','monte','sierra','corteza','caliza','atardecer','roble','reflejo','llanura']){
      const l=document.createElement('link')
      l.rel='preload';l.as='script';l.fetchPriority='low'
      l.href=new URL('naturaleza/'+id+'.js',raiz).href
      document.head.append(l)
    }
  }
  window.miniES={}
  function script(ruta){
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
    const mapas=texturas.map(url=>cargador.loadAsync(url).then(m=>{
      m.colorSpace=T.SRGBColorSpace;m.flipY=false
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
        for(let j=0;j<uv.length;j++,cursor+=2)uv[j]=b.getUint16(cursor,true)/65535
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
      grupo.add(new T.Mesh(g,material))
    }
    return grupo
  }
  async function personajes(T){
    const buffer=await window.lecturaES,bytes=new Uint8Array(buffer),b=new DataView(buffer)
    let off=bytes.indexOf(10)
    const parejas=JSON.parse(new TextDecoder().decode(bytes.subarray(0,off++)))
    const materiales=new Map()
    const crear=({datos,rig})=>{
      const grupo=datos.map(d=>{
        let o
        if(d.mat){
          const [name,roughness,metalness,side]=d.mat
          if(!materiales.has(name))materiales.set(name,new T.MeshStandardMaterial({name,roughness,metalness,side,vertexColors:true}))
          const g=new T.BufferGeometry(),pos=new Float32Array(d.n*3),col=new Float32Array(d.n*3)
          for(let j=0;j<pos.length;j++,off+=2)pos[j]=b.getInt16(off,true)/8
          g.setAttribute('position',new T.BufferAttribute(pos,3))
          g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buffer,off,pos.length),3,true));off+=pos.length
          for(let j=0;j<col.length;j++)col[j]=(bytes[off++]/255)**2
          g.setAttribute('color',new T.BufferAttribute(col,3))
          const ind=new Uint16Array(d.k)
          let prev=0
          for(let i=0;i<d.k;i++){
            let delta=0,k=0,v
            do{v=bytes[off++];delta|=(v&127)<<k;k+=7}while(v&128)
            ind[i]=prev+=(delta>>>1)^-(delta&1)
          }
          g.setIndex(new T.BufferAttribute(ind,1))
          o=new T.Mesh(g,materiales.get(name))
        }else o=new T.Group()
        return o
      })
      return montar(datos,rig,grupo)
    }
    function montar(datos,rig,grupo){
      datos.forEach((d,i)=>{
        const o=grupo[i]
        o.position.fromArray(d.x);o.quaternion.fromArray(d.q);o.scale.fromArray(d.s)
        o.name=d.name
        return o
      })
      datos.forEach((d,i)=>{
        if(d.p>=0)grupo[d.p].add(grupo[i])
        if(d.fore!=null)grupo[i].userData.fore=grupo[d.fore]
        if(d.knee!=null)grupo[i].userData.knee=grupo[d.knee]
      })
      const ref=v=>Array.isArray(v)?v.map(ref):typeof v==='number'?grupo[v]:v
      grupo[0].userData.rig=Object.fromEntries(Object.entries(rig).map(([k,v])=>[k,ref(v)]))
      return grupo[0]
    }
    // Cada mundo conserva la postura de su guía. Geometría y materiales son compartidos.
    const modelos=parejas.map(crear)
    const copiar=i=>{
      const {datos,rig}=parejas[i]
      const originales=[]
      modelos[i].traverse(o=>originales.push(o))
      return montar(datos,rig,originales.map(o=>o.isMesh?new T.Mesh(o.geometry,o.material):new T.Group()))
    }
    return {...window.gestosES(T),createFather:()=>copiar(0),createDog:()=>copiar(1)}
  }
  return {script,descomprimir,fuentes,motor,forma,personajes}
})()
