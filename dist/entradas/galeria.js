/* Solo se consultan señales del propio navegador. La copia local funciona sin conexión. */
'use strict'
window.viajeES=(()=>{
  const local=location.protocol==='file:'
  const tactil=matchMedia('(pointer:coarse), (max-width:760px)')
  const hastaAqui=performance.now()
  const pendientes=new Map()
  function cargar(src){
    if(!pendientes.has(src))pendientes.set(src,new Promise((ok,error)=>{
      const s=document.createElement('script')
      s.src=src
      s.onload=ok
      s.onerror=()=>{pendientes.delete(src);error(new Error(src))}
      document.head.append(s)
    }))
    return pendientes.get(src)
  }
  return {
    cargar,
    get movil(){return tactil.matches},
    get ahorro(){
      const red=navigator.connection
      return !!red?.saveData||(!local&&(
        !navigator.onLine || ['slow-2g','2g','3g'].includes(red?.effectiveType)||
        (red?.downlink>0&&red.downlink<2.5)||red?.rtt>=350||
        (tactil.matches&&hastaAqui>1350)
      ))
    }
  }
})()

/* Mismo catálogo para las tres entradas. Al abrir una foto se conserva la cuadrícula. */
window.crearGaleriaES=function({obras,porRef,panel,ficha,abrirPanel,icon,icono,esc,reduccion,seleccionPortada,verEnSala}){
  const medios=window.mediosES,viaje=window.viajeES
  const buscar=s=>panel.querySelector(s),ver=s=>ficha.querySelector(s)
  const normalizar=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
  const indice=obras.map(o=>normalizar([o.titulo,o.serie,o.ref,o.tipo].join(' ')))
  let resultados=obras,cerca,rejilla
  function miniatura(img){
    if(img.hasAttribute('src'))return
    img.onerror=()=>{img.removeAttribute('src');img.parentElement.classList.add('sinImagen')}
    img.onload=()=>img.parentElement.classList.remove('sinImagen')
    img.src=img.dataset.mini
  }
  function catalogo(tipo=''){
    const filtros=['','Móviles','Escultura','Pintura','Dibujo']
    abrirPanel('catalogo','Obras','<div class="filtros"><div>'+filtros.map(t=>'<button data-tipo="'+t+'">'+(t||'Todas')+'</button>').join('')+'</div></div><div class="rejilla"></div>')
    const cabecera=buscar('.linea')
    cabecera.querySelector('h2').insertAdjacentHTML('beforeend',' <span class="resultado" role="status"></span>')
    cabecera.lastElementChild.insertAdjacentHTML('beforebegin','<label class="buscarObra">'+icon('lupa',18)+'<input type="search" enterkeyhint="search" aria-label="Buscar obras" placeholder="Buscar"></label>')
    const campo=buscar('input'),contador=buscar('.resultado')
    const botones=buscar('.filtros').querySelectorAll('button')
    rejilla=buscar('.rejilla')
    cerca?.disconnect()
    cerca=new IntersectionObserver(entradas=>{
      for(const {target,isIntersecting} of entradas)if(isIntersecting&&target.isConnected){
        miniatura(target)
        cerca.unobserve(target)
      }
    },{root:rejilla,rootMargin:viaje.ahorro?'90px 0px':'260px 0px'})
    function listar(){
      const texto=normalizar(campo.value)
      resultados=obras.filter((o,i)=>(!tipo||tipo===o.tipo)&&indice[i].includes(texto))
      botones.forEach(b=>b.setAttribute('aria-pressed',String(tipo===b.dataset.tipo)))
      contador.textContent=resultados.length
      cerca.disconnect()
      rejilla.innerHTML=resultados.map(o=>'<button data-ref="'+o.ref+'"><figure><img decoding="async" data-mini="'+(viaje.movil||viaje.ahorro||o.foto.startsWith('../assets/arc-')||o.ref==='mov-006'?medios.mini(o.ref):'ligera/archivo/'+o.ref+'.webp')+'" alt=""></figure><small>'+o.ref+'</small><span>'+esc(o.titulo)+'</span></button>').join('')
      rejilla.scrollTop=0
      if(!resultados.length){
        rejilla.innerHTML='<div class="sinResultados"><p>No se han encontrado obras.</p><button>Ver todas las obras</button></div>'
        rejilla.querySelector('button').onclick=()=>{campo.value='';tipo='';listar();botones[0].focus()}
        return
      }
      rejilla.querySelectorAll('img').forEach((img,i)=>{
        if(i<(viaje.movil?4:8))miniatura(img)
        else cerca.observe(img)
      })
    }
    botones.forEach(b=>b.onclick=()=>{tipo=b.dataset.tipo;listar()})
    campo.oninput=listar
    campo.onkeydown=e=>{
      if(e.key==='Enter'){
        e.preventDefault()
        rejilla.querySelector('button')?.focus()
      }
    }
    listar()
  }
  panel.addEventListener('close',()=>{if(!panel.open)cerca?.disconnect()})

  let lista,pos,obra,toma,revision=0,parar,render=0,portada=false
  // Algunas obras destacadas tienen una foto de estudio y una en su entorno.
  const estudio=ref=>portada&&ref==='mov-023'
  const esEstudio=i=>estudio(obra.ref)&&i===0
  const indiceFoto=i=>i-Number(estudio(obra.ref))
  const URLestudio=medios.pase('baskets')
  const minifoto=i=>esEstudio(i)?URLestudio:medios.mini(obra.ref,indiceFoto(i))
  const marcos={'esc-009':.8,'esc-032':1.08,'esc-054':1.12,'pin-062':1.12}
  let escala=1,x=0,y=0,calidad=0,espera
  const girable='DecompressionStream' in window&&'WebGL2RenderingContext' in window
  ficha.innerHTML='<div class="barra accionesFoto"><button class="texto regresar" data-cerrar>'+icon('volver')+'<span></span></button>'+
    '<button class="texto salaObra" aria-haspopup="dialog">'+icon('cubo',17)+' Ver en sala 3D</button>'+
    '<button class="texto zoomObra"></button></div>'+
    '<div class="ampliada"><img alt="" draggable="false"><button class="reintento" hidden>Reintentar</button></div>'+
    '<div class="pieObra"><div class="opcionesFoto"><div class="vistasObra"></div><button class="giroObra"></button></div>'+
    '<div class="datosObra" aria-live="polite" aria-atomic="true"><div class="tipoObra"></div><h2 id="nombreFicha"></h2></div>'+
    '<div class="mandosObra">'+icono('volver','Obra anterior','data-foto="-1"')+'<span class="numeroObra"></span>'+
    icono('ir','Obra siguiente','data-foto="1"')+'<a class="texto verDetalle">Luz 3D ↗</a><a class="texto enlaceFicha">Ver ficha '+icon('abrir',16)+'</a></div></div>'
  const lienzo=ver('.ampliada'),zoom=ver('.zoomObra'),vistas=ver('.vistasObra'),giro=ver('.giroObra')
  const reintento=ver('.reintento'),numero=ver('.numeroObra')
  const flechas=ficha.querySelectorAll('[data-foto]')
  const sala=ver('.salaObra')
  sala.onclick=()=>{
    cerrarGiro()
    verEnSala(obra,sala)
  }
  let imagen=lienzo.querySelector('img')
  function fotografia(ref){
    const desdeCatalogo=panel.open&&panel.classList.contains('catalogo')
    portada=!desdeCatalogo
    lista=desdeCatalogo?resultados:seleccionPortada()
    if(!lista.includes(porRef.get(ref)))lista=obras
    ver('.regresar span').textContent=desdeCatalogo?'Obras':'Volver'
    cambiar(lista.indexOf(porRef.get(ref)))
    if(!ficha.open)ficha.showModal()
  }
  function cambiar(n){
    pos=(n+lista.length)%lista.length
    obra=lista[pos]
    const {ref,titulo,serie,tipo,id}=obra
    ver('#nombreFicha').textContent=titulo
    ver('.tipoObra').textContent=tipo+(tipo===serie?'':' · '+serie)
    ver('.enlaceFicha').href='../index.html#/obra/'+id
    numero.textContent=(pos+1)+' / '+lista.length
    flechas.forEach(el=>el.hidden=lista.length<2)
    const total=medios.num(ref)+Number(estudio(ref))
    vistas.replaceChildren()
    if(total>1)for(let i=0;i<total;i++){
      const b=document.createElement('button')
      b.setAttribute('aria-label','Foto '+(i+1)+' de '+total)
      const mini=new Image()
      mini.alt=''
      mini.dataset.mini=minifoto(i)
      b.append(mini)
      miniatura(mini)
      b.onclick=()=>mostrar(i)
      vistas.append(b)
    }
    const detalle=ver('.verDetalle')
    detalle.href='../Detalles.html#'+ref
    detalle.hidden=!medios.es3d(ref)
    giro.hidden=!girable||!medios.es3d(ref)
    ver('.opcionesFoto').hidden=total===1&&giro.hidden
    mostrar(0)
  }
  function mostrar(i){
    const turno=++revision
    toma=i
    cerrarGiro()
    calidad=0
    clearTimeout(espera)
    reintento.hidden=true
    ajustar(1)
    Array.from(vistas.children).forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
    const mini=minifoto(i)
    const boton=panel.open&&rejilla?.querySelector('[data-ref="'+obra.ref+'"] img')
    const previa=!i&&boton?.naturalWidth?boton.currentSrc:mini
    imagen.hidden=true
    imagen.removeAttribute('src')
    // Un desplazamiento rápido solo solicita miniaturas hasta detener el dedo.
    cargarFoto(previa,1,turno)
    const fuente=()=>viaje.movil||viaje.ahorro?(esEstudio(i)?URLestudio:medios.foto(obra.ref,indiceFoto(i))):original()
    espera=setTimeout(()=>cargarFoto(fuente(),2,turno),ficha.open?96:0)
  }
  async function original(){
    if(esEstudio(toma))return '../assets/hero-work-baskets-real-neutral-v3.webp'
    if(!indiceFoto(toma))return obra.foto
    const {ref}=obra,i=indiceFoto(toma)
    if(!window.fotosObraES)await viaje.cargar('ligera/fotos-obra.js?v=paso14')
    return '../'+window.fotosObraES[ref].fotos[i].src
  }
  async function cargarFoto(fuente,nivel,turno){
    try{
      const src=await fuente
      if(turno!==revision||nivel<=calidad)return
      const nueva=new Image()
      nueva.alt=obra.titulo+(vistas.childElementCount>1?' · Foto '+(toma+1):'')
      nueva.draggable=false
      nueva.fetchPriority='high'
      nueva.src=src
      await nueva.decode()
      if(turno!==revision||nivel<=calidad)return
      calidad=nivel
      imagen.replaceWith(nueva)
      imagen=nueva
      mover()
      if(nivel>1)reintento.hidden=true
      if(!reduccion.matches&&nivel===1)imagen.animate([{opacity:.55},{opacity:1}],{duration:110})
    }catch{
      if(turno===revision&&nivel>=2&&calidad<nivel)reintento.hidden=false
    }
  }
  function reintentar(){
    reintento.hidden=true
    if(escala>1)cargarFoto(original(),3,revision)
    else mostrar(toma)
  }
  reintento.onclick=reintentar
  window.addEventListener('online',()=>{
    if(panel.open)panel.querySelectorAll('img[data-mini]:not([src])').forEach(img=>cerca.observe(img))
    if(ficha.open&&!reintento.hidden)reintentar()
  })
  ficha.addEventListener('close',()=>{
    if(ficha.open)return
    revision++
    clearTimeout(espera)
    cerrarGiro()
    imagen.removeAttribute('src')
    if(!panel.open||!rejilla?.isConnected)return
    const b=rejilla.querySelector('[data-ref="'+obra.ref+'"]')
    if(b){
      b.focus({preventScroll:true})
      b.scrollIntoView({block:'nearest',behavior:'instant'})
    }
  })

  // En 3D se abre únicamente la forma elegida sobre el mismo fondo.
  function cerrarGiro(){
    render++
    parar?.()
    parar=null
    lienzo.classList.remove('enGiro')
    giro.innerHTML=icon('giro',21)+' Girar en 3D'
    zoom.hidden=false
  }
  giro.onclick=async()=>{
    if(lienzo.classList.contains('enGiro')){cerrarGiro();return}
    const turno=++render
    ajustar(1)
    zoom.hidden=true
    lienzo.classList.add('enGiro')
    giro.innerHTML=icon('cerrar',16)+' Cancelar'
    try{
      await Promise.all([window.baseES||viaje.cargar('base3d.js?v=paso12'),window.montarGiro||viaje.cargar('giro.js?v=paso5')])
      if(turno===render)parar=window.montarGiro(lienzo,obra.ref)
    }catch{if(turno===render)falloGiro()}
  }
  function falloGiro(){cerrarGiro();giro.textContent='Reintentar 3D'}
  lienzo.addEventListener('fallo3d',falloGiro)
  lienzo.addEventListener('listo3d',()=>{giro.textContent='Ver foto'})
  function mover(){
    const w=lienzo.clientWidth,h=lienzo.clientHeight
    const proporcion=imagen.naturalWidth/imagen.naturalHeight||1
    // Ajuste de márgenes de estudio comprobados. Se respeta la proporción de la foto.
    const marco=obra&&!toma&&(esEstudio(toma) ? .8 : marcos[obra.ref])
    const ajuste=marco&&w&&h?Math.max(1,Math.min(w/marco,h)/Math.min(w/proporcion,h)):1
    const escalaVista=escala*ajuste
    const mx=Math.max(0,(Math.min(w,h*proporcion)*escalaVista-w)/2)
    const my=Math.max(0,(Math.min(h,w/proporcion)*escalaVista-h)/2)
    x=Math.min(mx,Math.max(-mx,x));y=Math.min(my,Math.max(-my,y))
    imagen.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+escalaVista+') var(--frontal, )'
  }
  function ajustar(z,cx=0,cy=0){
    z=Math.max(1,Math.min(5,z))
    const inicial=escala
    x=cx+(x-cx)*z/inicial
    y=cy+(y-cy)*z/inicial
    escala=z
    if(z===1)x=y=0
    if(z>1&&inicial===1&&calidad<3)cargarFoto(original(),3,revision)
    if((z>1)!==(inicial>1)||!zoom.firstChild){
      zoom.innerHTML=z>1?icon('cerrar',16)+' Ajustar':icon('lupa',17)+' Ampliar'
      lienzo.classList.toggle('conZoom',z>1)
    }
    mover()
  }
  zoom.onclick=()=>ajustar(escala>1?1:2.5)
  new ResizeObserver(mover).observe(lienzo)
  const dedos=new Map()
  let origen,distancia,multiple
  const separar=()=>{
    const [a,b]=dedos.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  lienzo.onpointerdown=e=>{
    if(e.button!==0||e.target.closest('button,canvas')||lienzo.classList.contains('enGiro'))return
    lienzo.setPointerCapture(e.pointerId)
    dedos.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(dedos.size===1){origen={x:e.clientX,y:e.clientY};multiple=false}
    else{distancia=separar();multiple=true}
  }
  lienzo.onpointermove=e=>{
    const previo=dedos.get(e.pointerId)
    if(!previo)return
    dedos.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(dedos.size===2){
      const [a,b]=dedos.values(),r=lienzo.getBoundingClientRect()
      const d=separar()
      if(distancia)ajustar(escala*d/distancia,(a.x+b.x-r.width)/2-r.left,(a.y+b.y-r.height)/2-r.top)
      distancia=d
    }else if(escala>1){
      x+=e.clientX-previo.x;y+=e.clientY-previo.y;mover()
    }
  }
  lienzo.onpointercancel=lienzo.onlostpointercapture=e=>dedos.delete(e.pointerId)
  lienzo.onpointerup=e=>{
    if(!dedos.delete(e.pointerId)||dedos.size||multiple)return
    const dx=e.clientX-origen.x,dy=e.clientY-origen.y
    if(Math.hypot(dx,dy)<9){
      const r=lienzo.getBoundingClientRect()
      ajustar(escala>1?1:2.5,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
    }else if(escala===1&&dy>75&&dy>Math.abs(dx)*1.5){
      ficha.close()
    }else if(escala===1&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.25&&lista.length>1){
      cambiar(pos+(dx<0?1:-1))
    }
  }
  flechas.forEach(el=>el.onclick=()=>cambiar(pos+Number(el.dataset.foto)))
  ficha.onkeydown=e=>{
    if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
      e.preventDefault()
      const d=e.key==='ArrowLeft'?-1:1
      if(lienzo.classList.contains('listo'))lienzo.dispatchEvent(new CustomEvent('girar',{detail:d}))
      else if(lista.length>1)cambiar(pos+d)
    }
  }
  return {catalogo,fotografia}
}
