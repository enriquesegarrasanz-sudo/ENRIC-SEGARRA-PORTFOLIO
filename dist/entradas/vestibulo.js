/* La navegación y la selección funcionan antes de iniciar WebGL. */
'use strict'
window.abrirVestibulo=function({hero,main,cabecera,marca,verObras,icon,icono,porRef,secciones,esc,reduccion}){

  const $=(q,root=document)=>root.querySelector(q)
  if(new URL(document.baseURI).pathname.endsWith('/entradas/'))marca=marca.replace('href="vestibulo.html"','href="../index.html"')
  const enlaces=secciones.map(([path,t])=>{
    if(['moviles','escultura','pintura','dibujo'].includes(path))return '<button data-accion="catalogo" data-filtro="'+t+'">'+t+'</button>'
    return '<a href="../index.html#/'+path+'">'+({jardin:'Jardín','trayectoria-contacto':'El artista'}[path]||t)+'</a>'
  }).join('')
  cabecera.innerHTML=marca+'<nav aria-label="Navegación principal"><div class="secciones">'+enlaces+'</div>'+verObras+icono('menu','Menú','data-accion="menu"','menu')+'</nav>'
  $('.catalogar',cabecera).setAttribute('aria-label','Ver todas las obras')
  $('#pie').innerHTML=marca+'<a href="../index.html#/trayectoria-contacto">Trayectoria y contacto '+icon('abrir',15)+'</a><a href="#contenido" class="texto">Volver arriba '+icon('bajar',17)+'</a>'

  const grupo=$('.compania')
  const modos={sola:'Visita libre',personaje:'Enric y Floki',enric:'Enric',floki:'Floki'}
  const caras=m=>'<span>'+(m!=='floki'?'<img src="../motor/mini/rostro.webp" alt="">':'')+(m!=='enric'?'<img src="../motor/mini/perro.webp" alt="">':'')+'</span>'
  grupo.innerHTML='<button class="texto guia" aria-pressed="false"></button><button class="desplegar" aria-label="Elegir compañía" aria-controls="opciones" aria-expanded="false">'+icon('bajar',17)+'</button><div id="opciones" hidden><p>¿Con quién quieres ir?</p>'+Object.entries(modos).map(([m,t])=>'<button data-modo="'+m+'">'+t+'<i></i></button>').join('')+'</div>'
  const btn=$('.guia',grupo),lista=$('#opciones'),elegir=$('.desplegar')
  const ayuda=document.createElement('div')
  ayuda.className='pista'
  ayuda.innerHTML='<span role="status"></span><button class="centrar" hidden>Volver al centro</button><button class="saltar" hidden>Saltar '+icon('ir',15)+'</button>'
  hero.append(ayuda)
  let modo='personaje',empezado=false,escena=null,fallo=false,ultima='personaje',interrumpida=false,activa=true
  const viaje=window.viajeES,medios=window.mediosES
  const ahorrarGuias=()=>navigator.connection?.saveData||['slow-2g','2g','3g'].includes(navigator.connection?.effectiveType)
  let diferido=ahorrarGuias()||location.hash.includes('?sala=')
  let bienvenida=!reduccion.matches&&!location.hash.includes('?sala=')
  try{
    if(sessionStorage.getItem('enric.bienvenida'))bienvenida=false
    const anterior=sessionStorage.getItem('enric.compania')
    if(Object.hasOwn(modos,anterior))modo=anterior
  }catch{}
  const saltar=$('.saltar',ayuda),titulo=$('.atriotitulo p',hero),rotulo=$('.kicker',hero)
  const repetir=document.createElement('button')
  repetir.className='repetir'
  repetir.innerHTML=(diferido?'Ver bienvenida en 3D ':'Repetir bienvenida ')+icon('giro',19)
  lista.append(repetir)
  // Los cuatro modos están disponibles desde el primer fotograma, incluso sin WebGL.
  const inicioVisita=$('.atriotitulo',hero)
  const opciones=document.createElement('div')
  opciones.className='modos-inicio'
  const ojo='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.3"/></svg>'
  opciones.innerHTML=['personaje','enric','floki','sola'].map(m=>
    '<button data-compania="'+m+'">'+(m==='sola'?ojo:caras(m))+modos[m]+'</button>').join('')
  inicioVisita.append(opciones)
  titulo.textContent='¿Cómo quieres hacer la visita?'
  rotulo.textContent='Museo en 3D'
  let reloj
  function anunciar(presentando){
    inicioVisita.hidden=!presentando
    clearTimeout(reloj)
    if(presentando)reloj=setTimeout(omitir,8000)
  }
  opciones.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    omitir()
    cambiar(b.dataset.compania)
    if(!e.detail)btn.focus({preventScroll:true})
    if(modo!=='sola')iniciar()
  }
  function fin(){
    bienvenida=false
    try{sessionStorage.setItem('enric.bienvenida','1')}catch{}
    anunciar(false)
    pista()
  }
  function omitir(){
    if(!bienvenida)return
    escena?.terminarIntro()
    fin()
  }
  function presentar(){
    if(!escena)return
    escena.bienvenida(()=>{},fin)
  }
  saltar.onclick=omitir
  hero.addEventListener('interaccion',omitir)
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-vista]'))return
    if(e.target.closest('[data-sala],[data-accion],.bajar,.desplegar,.guia,.actor,.pasos,.secciones'))omitir()
  },true)
  document.addEventListener('keydown',e=>{
    if(['Escape','ArrowLeft','ArrowRight','w','a','s','d'].includes(e.key))omitir()
  })
  reduccion.addEventListener('change',()=>{if(reduccion.matches)omitir()})
  function desplegar(abrir){
    lista.hidden=!abrir
    elegir.setAttribute('aria-expanded',String(abrir))
  }
  function pista(){
    const visible=modo!=='sola'
    saltar.hidden=!bienvenida
    repetir.hidden=fallo
    hero.classList.toggle('presentando',bienvenida)
    $('.pista span').textContent=bienvenida?'':diferido?(viaje.movil?'Desliza para cambiar de sala':'Toca una puerta para entrar en 3D'):fallo?(visible?'Elige una puerta para entrar con '+modos[modo]+'.':''):
      visible?(escena?'Toca el suelo para caminar':''):(escena?'Arrastra para mirar':'')
    hero.classList.toggle('conGuia',visible&&!fallo)
    hero.classList.toggle('libre',!visible&&!fallo)
  }
  function cambiar(m,guardar=true){
    if(guardar)try{sessionStorage.setItem('enric.compania',m)}catch{}
    modo=m
    if(m!=='sola')ultima=m
    btn.innerHTML=caras(ultima)+(m==='sola'?'Con '+modos[ultima]:modos[m]+' '+icon('cerrar',14))
    btn.setAttribute('aria-pressed',String(m!=='sola'))
    btn.setAttribute('aria-label',m==='sola'?'Visitar con '+modos[ultima]:'Continuar sin '+modos[m])
    opciones.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.compania===m)))
    lista.querySelectorAll('[data-modo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modo===m)))
    desplegar(false)
    pista()
    escena?.elegir(modo)
  }
  if(bienvenida)modo='personaje'
  cambiar(modo,false)
  anunciar(bienvenida)
  repetir.onclick=()=>{
    cambiar('personaje')
    bienvenida=true
    anunciar(true);pista()
    if(escena)presentar()
    else iniciar()
    saltar.focus({preventScroll:true})
  }
  btn.onclick=()=>{cambiar(modo==='sola'?ultima:'sola');iniciar()}
  elegir.onclick=()=>desplegar(lista.hidden)
  lista.onclick=e=>{
    const b=e.target.closest('button')
    if(b?.dataset.modo){cambiar(b.dataset.modo);btn.focus({preventScroll:true});iniciar()}
  }
  document.addEventListener('pointerdown',e=>{if(!grupo.contains(e.target))desplegar(false)})
  grupo.onfocusout=e=>{if(e.relatedTarget&&!grupo.contains(e.relatedTarget))desplegar(false)}
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!lista.hidden){desplegar(false);elegir.focus()}})

  // El dibujo se expone desde el catálogo. La versión de portada tiene el papel recortado.
  const seleccion=[
    ['blue-green-drawing','dib-027'],['circle','esc-054'],['portrait',''],
    ['baskets','mov-023'],['figure','esc-008'],['painted-relief','pin-062'],
    ['wire','mov-020'],['arcs','esc-032'],['corrugated','mov-012']
  ].map(([nombre,ref])=>{
    const o=porRef.get(ref)
    const foto=!o?'hero-portrait-real-neutral-v3.webp':ref==='dib-027'?'drawing-015178-catalogue.webp':'hero-work-'+nombre+'-real-neutral-v3.webp'
    return {ref,titulo:o?.titulo||'Enric Segarra i Garibo',alt:o?.titulo||'Enric con una talla de madera',
      url:'../index.html#/'+(o?'obra/'+o.id:'trayectoria-contacto'),imagen:'../assets/'+foto,
      ligera:!o||ref==='dib-027'?'../assets/'+foto:medios.pase(nombre)}
  })
  const archivo=document.createElement('section')
  archivo.id='archivo'
  archivo.setAttribute('aria-label','Enric y su obra')
  archivo.setAttribute('aria-roledescription','carrusel')
  archivo.tabIndex=-1
  archivo.innerHTML='<div class="seleccion"><div class="laminas"></div><div class="leyenda">'+
    '<div class="cartela"></div><div class="transporte"><span class="cuenta"></span>'+
    icono('volver','Anterior','data-mover="-1"','anterior')+'<button class="reproducir"></button>'+
    icono('ir','Siguiente','data-mover="1"','siguiente')+
    '<button class="pantalla" aria-label="Pantalla completa">'+
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg></button></div></div>'+
    '<div class="marcas">'+seleccion.map(({titulo},i)=>'<button data-ir="'+i+'" aria-label="'+(i+1)+'. '+esc(titulo)+'"></button>').join('')+'</div></div>'
  main.append(archivo)
  const laminas=$('.laminas'),cartela=$('.cartela'),play=$('.reproducir')
  const dos=n=>String(n).padStart(2,'0')
  let pos=0,parado=reduccion.matches,visible=false,ciclo,revision=0
  function programar(){
    clearTimeout(ciclo)
    play.setAttribute('aria-label',parado?'Reproducir selección':'Pausar selección')
    play.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="'+(parado?'M4 1 15 8 4 15Z':'M3 2h3v12H3zm7 0h3v12h-3z')+'"/></svg>'
    if(visible&&!parado&&!interrumpida&&!document.hidden)ciclo=setTimeout(()=>pasar(pos+1),5600)
  }
  async function pasar(n){
    clearTimeout(ciclo)
    const turno=++revision
    pos=(n+seleccion.length)%seleccion.length
    const {ref,titulo,alt,url,imagen,ligera}=seleccion[pos]
    const img=new Image()
    img.alt=alt
    img.decoding='async'
    img.src=ahorrarGuias()?ligera:imagen
    img.className=ref?'arte':'retrato'
    try{await img.decode()}catch{
      img.src=img.src===new URL(ligera,document.baseURI).href?imagen:ligera
      try{await img.decode()}catch{if(turno===revision)programar();return}
    }
    if(turno!==revision)return
    const pieza=document.createElement(ref?'button':'a')
    if(ref){pieza.dataset.ref=ref;pieza.setAttribute('aria-label','Ampliar '+titulo)}
    else pieza.href=url
    pieza.append(img)
    const anterior=laminas.lastElementChild
    if(anterior){
      anterior.inert=true
      anterior.classList.remove('actual')
      setTimeout(()=>anterior.remove(),950)
    }
    laminas.append(pieza)
    pieza.getBoundingClientRect()
    pieza.classList.add('actual')
    cartela.setAttribute('aria-live',parado?'polite':'off')
    cartela.innerHTML='<h2><a href="'+url+'">'+esc(titulo)+' '+icon('abrir',17)+'</a></h2>'
    $('.cuenta').innerHTML=dos(pos+1)+' <i>/</i> '+dos(seleccion.length)
    archivo.querySelectorAll('[data-ir]').forEach((b,i)=>b.setAttribute('aria-current',String(i===pos)))
    programar()
  }
  archivo.querySelectorAll('[data-mover]').forEach(b=>b.onclick=()=>pasar(pos+Number(b.dataset.mover)))
  archivo.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>pasar(Number(b.dataset.ir)))
  reduccion.addEventListener('change',()=>{parado=reduccion.matches;programar()})
  play.onclick=()=>{parado=!parado;programar()}
  const pantalla=$('.pantalla')
  const salirPantalla=()=>{
    archivo.classList.remove('ampliar')
    pantalla.setAttribute('aria-label','Pantalla completa')
  }
  pantalla.onclick=async()=>{
    if(document.fullscreenElement){await document.exitFullscreen();return}
    if(archivo.classList.contains('ampliar')){salirPantalla();return}
    try{await archivo.requestFullscreen()}catch{archivo.classList.add('ampliar')}
    pantalla.setAttribute('aria-label','Salir de pantalla completa')
  }
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)salirPantalla()})
  document.addEventListener('keydown',e=>{if(e.key==='Escape')salirPantalla()})
  archivo.addEventListener('keydown',e=>{
    if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();pasar(pos+(e.key==='ArrowRight'?1:-1))}
  })
  let gesto
  laminas.addEventListener('touchstart',e=>gesto=e.touches.length===1?e.touches[0]:null,{passive:true})
  laminas.addEventListener('touchcancel',()=>gesto=null,{passive:true})
  laminas.addEventListener('touchend',e=>{
    if(!gesto||e.touches.length)return
    const d=e.changedTouches[0].clientX-gesto.clientX
    const dy=e.changedTouches[0].clientY-gesto.clientY
    gesto=null
    if(Math.abs(dy)*1.25>Math.abs(d))return
    if(Math.abs(d)>52)pasar(pos+(d<0?1:-1))
  },{passive:true})
  const fotos=new IntersectionObserver(([e])=>{
    if(e.intersectionRatio>=.01){pasar(0);fotos.disconnect()}
  },{rootMargin:'0px 0px 0px 0px',threshold:.01})
  fotos.observe(archivo)
  const adelantar=()=>{if(!revision){fotos.disconnect();pasar(0)}}
  $('.bajar',hero).addEventListener('pointerenter',adelantar,{once:true})
  $('.bajar',hero).addEventListener('click',adelantar)
  new IntersectionObserver(([e])=>{visible=e.intersectionRatio>=.3;programar()},{threshold:[0,.3]}).observe(archivo)
  // Dejar que una pulsación inmediata en «Ver obras» se adelante al motor.
  const margen=viaje.movil&&location.protocol!=='file:'?performance.now()+800:0
  let arranque
  function actualizar(){
    interrumpida=Boolean(document.querySelector('dialog[open]'))||document.hidden
    if(escena&&bienvenida&&(interrumpida||!activa))omitir()
    escena?.pausar(interrumpida||!activa)
    programar()
    clearTimeout(arranque)
    if(!interrumpida&&activa&&!empezado&&!diferido){
      const comenzar=()=>{
        if(ahorrarGuias()){diferido=true;pista();return}
        iniciar()
      }
      if(performance.now()<margen)arranque=setTimeout(comenzar,margen-performance.now())
      else comenzar()
    }
  }
  new MutationObserver(actualizar).observe(document.body,{attributes:true,attributeFilter:['open'],subtree:true})
  document.addEventListener('visibilitychange',actualizar)
  new IntersectionObserver(([e])=>{activa=e.intersectionRatio>.18;actualizar()},{threshold:[0,.18]}).observe(hero)
  // Después del primer dibujo, adelantar solo los ficheros comunes de la
  // visita. Las mallas y el jardín completo esperan a que se elija una sala.
  function adelantarVisita(){
    if(location.protocol==='file:'||!activa||interrumpida||viaje.movil||viaje.ahorro)return

    for(const src of ['ligera/portadas/jardin.webp','ligera/salas.js?v=taller2','../motor/datos.js','../motor/escultura.js']){
      const l=document.createElement('link')
      l.rel='prefetch';l.as=src.endsWith('webp')?'image':'script';l.fetchPriority='low';l.href=src
      document.head.append(l)
    }
  }
  const cargar=viaje.cargar
  async function iniciar(){
    if(empezado||interrumpida)return
    empezado=true
    diferido=false
    repetir.innerHTML='Repetir bienvenida '+icon('giro',19)
    pista()
    try{
      await Promise.all([cargar('base3d.js?v=taller2'),cargar('sala.js?v=taller2')])
      escena=await window.salaEnric({hero,reduccion})
      escena.elegir(modo)
      if(bienvenida&&activa&&!interrumpida)presentar()
      else if(bienvenida)fin()
      setTimeout(adelantarVisita,1100)
      actualizar()
    }catch(error){
      fallo=true;fin()
      console.warn('Se mantienen los accesos directos a las salas.',error)
    }
    pista()
  }
  return {seleccion:seleccion.map(o=>porRef.get(o.ref)).filter(Boolean),modo:()=>modo,pausar:act=>{interrumpida=act;actualizar()}}
}
