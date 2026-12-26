(() => {
'use strict'
const $ = (s, root=document) => root.querySelector(s)
const $$ = (s, root=document) => [...root.querySelectorAll(s)]
const el = id => document.getElementById(id)
const vista = document.body.className
const main = el('contenido'), panel = el('panel'), ficha = el('ficha')
const dos = i => String(i).padStart(2, '0')
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const flecha = '<path d="M4 12h16m-7-7 7 7-7 7"/>'
const dibujos = {
  ir: flecha, volver: '<g transform="rotate(180 12 12)">'+flecha+'</g>',
  bajar: '<g transform="rotate(90 12 12)">'+flecha+'</g>',
  abrir: '<path d="M5 19 19 5M6 5h13v13"/>',
  cerrar:'<path d="m5 5 14 14M19 5 5 19"/>',
  menu:'<path d="M2 9h20M2 15h20"/>',
  cuadro:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
  cubo:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/>',
  giro:'<path d="M5 15c-5-2-4-7 7-7s15 8 0 8m2.8-3.1L11 16l3.8 3.2"/>',
  lupa:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 6 6"/>',
  mas:'<path d="M4 12h16M12 4v16"/>'
}
const icon = (k,n=20) => '<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+dibujos[k]+'</svg>'
const icono = (k,label,data,cl='redondo') => '<button class="'+cl+'" aria-label="'+label+'" '+data+'>'+icon(k)+'</button>'
const marca = '<a class="firma" href="'+(vista==='index'?'index':vista)+'.html"><img width="50" height="50" alt="" src="marca.svg"><span>Enric Segarra i Garibo</span></a>'
const opciones = [
 ['vestibulo','El vestíbulo','Cinco puertas muestran una selección de obras. Pulsa una para entrar directamente en la sala.'],
 ['obra','Obra en movimiento','Gira una pieza con el dedo o el ratón. Recorre la selección y entra en el espacio de cada obra.'],
 ['maqueta','La maqueta','Mira el museo desde arriba. Elige una de las siete salas por su nombre o su número.']
]
if (vista==='index') {
  el('cabecera').innerHTML=marca+'<a class="texto" href="../index.html">Portada actual '+icon('abrir',16)+'</a>'
  main.innerHTML='<div class="tres"><p class="kicker">Museo en 3D</p><h1>Tres entradas al museo</h1><div class="versiones">'+opciones.map(([ruta,titulo,desc],i)=>
  '<a href="'+ruta+'.html"><figure><img alt="" src="vistas/'+ruta+'.jpg"></figure><div><small>0'+(i+1)+'</small><h2>'+titulo+'</h2>'+icon('abrir',22)+'</div><p>'+desc+'</p></a>').join('')+'</div></div>'
  el('pie').innerHTML='<span>Enric Segarra i Garibo</span><span>Prototipos de portada</span>'
  return
}

const salas = [
 ['galeria','Galería blanca','Escultura'],
 ['formas-organicas','Formas orgánicas','Escultura'],
 ['planos-curvos','Planos curvos','Escultura'],
 ['moviles','Móviles','Móviles'],
 ['pintura','Pintura','Pintura'],
 ['dibujo','Dibujo','Dibujo'],
 ['jardin','Jardín de las Salamandras','']
]
const secciones = [
 ['moviles','Móviles','hero-work-baskets-real-neutral-v3','33 obras'],
 ['escultura','Escultura','../archivo/esc-009-01','55 obras'],
 ['jardin','Jardín de las Lagartijas','arc-014849','Náquera'],
 ['pintura','Pintura','pin-001-estudio-v3','76 obras'],
 ['dibujo','Dibujo','drawing-015081-catalogue','53 obras'],
 ['arte-infantil','Arte infantil','bellas-arc-012548','20 colecciones'],
 ['exposiciones','Exposiciones','colomina-009086-professional','Archivo de exposiciones'],
 ['trayectoria-contacto','Trayectoria y contacto','retrato-artista','El artista']
]
const vivo=vista==='vestibulo'
const medios=window.mediosES, viaje=window.viajeES
const baseCartel='ligera/portadas/'
const obras = window.coleccion
const porRef = new Map(obras.map(o=>[o.ref,o]))
const reduccion = matchMedia('(prefers-reduced-motion: reduce)')
const verObras = '<button class="catalogar" data-accion="catalogo">'+icon('cuadro',17)+' Ver obras</button>'
const verSalas = '<button class="texto" data-accion="salas">'+icon('cubo',19)+' Salas 3D</button>'
const guiada = '<button class="texto guia" data-sala="0" data-guia><span><img src="../motor/mini/rostro.webp" alt=""><img src="../motor/mini/perro.webp" alt=""></span> Visita con Enric y Floki '+icon('abrir',15)+'</button>'
const abajo = '<a class="texto bajar" href="#archivo">'+icon('bajar',17)+' Obra y trayectoria</a>'
const cabecera=el('cabecera')
cabecera.innerHTML=marca+'<nav aria-label="Navegación principal"><a href="../index.html#/trayectoria-contacto">El artista</a><a href="../index.html#/exposiciones">Exposiciones</a>'+verObras+icono('menu','Menú','data-accion="menu"','menu')+'</nav>'
const portadas=medios&&[medios.pase('baskets'),medios.foto('esc-009'),'ligera/movil/pase/jardin.webp',medios.foto('pin-001'),medios.pase('blue-green-drawing'),'ligera/movil/pase/arte-infantil.webp','ligera/movil/pase/exposiciones.webp',medios.pase('retrato-artista')]
const directorio='<section id="archivo" aria-labelledby="nombreArchivo"><div class="linea"><h2 id="nombreArchivo">Obra y trayectoria</h2><button data-accion="catalogo" class="texto">'+icon('cuadro',17)+' Ver las 217 obras</button></div><div class="directorio">'+secciones.map(([path,t,img,d],i)=>
 '<a href="../index.html#/'+path+'"><figure><img loading="lazy" '+(vista==='obra'?'data-portada':'src')+'="'+(portadas?.[i]||'../assets/'+img+'.webp')+'" alt=""></figure><small>'+d+'</small><h3>'+t+icon('abrir',17)+'</h3></a>').join('')+'</div></section>'
const hero=document.createElement('section')
hero.setAttribute('aria-label','Museo en 3D')
hero.className='escena'
main.append(hero)
if(!vivo)main.insertAdjacentHTML('beforeend',directorio)
el('pie').innerHTML=marca+'<a class="texto" href="index.html">Comparar las tres portadas '+icon('abrir',15)+'</a><a href="../index.html">Portfolio completo</a>'

function hacerVestibulo(){
  const puertas=[[3,'Móviles',10.5],[1,'Escultura',29.7],[6,'Jardín',50],[4,'Pintura',70.3],[5,'Dibujo',89.5]]
  hero.innerHTML='<div class="atriotitulo"><h1 class="kicker">Museo en 3D</h1><p>Elige una sala</p></div>'+
  '<div class="pasillo"><div class="mural"><img class="edificio" src="ligera/umbral.webp" alt="Vestíbulo de cinco arcos con un móvil de cestas, una talla de madera, el jardín, un arca pintada y un dibujo en rojo." fetchpriority="high">'+puertas.map(([n,t,x])=>
   '<button class="entrada" data-sala="'+n+'" style="--x:'+x+'%" aria-label="Entrar en '+t+' en 3D"><span>'+t+'<i>'+icon('abrir',16)+'</i></span></button>').join('')+
  '</div></div><div class="pasos">'+icono('volver','Puerta anterior','data-paso="-1"')+'<div>'+puertas.map(([n,t],i)=>'<button data-puerta="'+i+'" data-sala="'+n+'" aria-label="Mostrar puerta de '+t+'">'+t+'</button>').join('')+'</div>'+icono('ir','Puerta siguiente','data-paso="1"')+'</div>'+
  '<div class="base"><button class="texto" data-accion="salas">'+icon('cubo')+' <span class="salasLargo">Elige una sala</span><span class="salasCorto">Salas 3D</span></button>'+'<a class="texto bajar" href="#archivo">'+icon('bajar',17)+' <span class="salasLargo">Enric y su obra</span><span class="salasCorto">Selección</span></a><div class="compania"></div>'+'</div>'
  const p=$('.pasillo'), m=$('.mural'), puertasDOM=$$('.entrada')
  let indice=2
  function centrar(i,suave=true){
    if (!p.clientWidth) return
    const j=(i+5)%5
    p.scrollTo({left:puertasDOM[j].offsetLeft-p.clientWidth/2,behavior:suave&&!reduccion.matches?'smooth':'instant'})
    indice=j
    marcar()
  }
  function marcar(){
    puertasDOM.forEach((b,i)=>b.classList.toggle('elegida',indice===i))
    $$('[data-puerta]').forEach((a,i)=>a.setAttribute('aria-current',String(i===indice)))
  }
  p.addEventListener('scroll',()=>{
    const x=p.scrollLeft+p.clientWidth/2
    indice=puertasDOM.map(a=>Math.abs(a.offsetLeft-x)).reduce((a,d,i,arr)=>d<arr[a]?i:a,0)
    marcar()
  },{passive:true})
  // Tocar un nombre mueve la vista. Solo la puerta abre el recorrido 3D.
  $$('[data-puerta]').forEach((b,i)=>b.onclick=()=>centrar(i))
  $$('[data-paso]').forEach(b=>b.onclick=()=>centrar(indice+Number(b.dataset.paso)))
  puertasDOM.forEach((b,i)=>b.onfocus=()=>{if(b.matches(':focus-visible'))centrar(i)})
  new ResizeObserver(()=>centrar(indice,false)).observe(m)
  centrar(2,false)
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
      document.querySelector('dialog[open]')||window.scrollY>hero.clientHeight/2||
      e.target.closest?.('input,select,textarea,#archivo,.compania'))return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      const i=puertasDOM.indexOf(document.activeElement)
      const j=((i===-1?indice:i)+(e.key==='ArrowRight'?1:-1)+5)%5
      e.preventDefault(); puertasDOM[j].focus({preventScroll:true})
    }
  })
}
function hacerMaqueta(){
  // Líneas para situar cada número fuera de las piezas expuestas.
  const posiciones=[[35.6,77.4],[46.1,14.4],[66.5,21.5],[25.7,7.4],[55.87,84.6],[15.36,70.5],[79.32,80.5]]
  hero.innerHTML='<div class="planoTexto"><div><p class="kicker">Museo en 3D</p><h1>Elige una sala</h1></div><div class="listaSalas">'+salas.map(([,t],i)=>'<button data-sala="'+i+'"><small>'+dos(i+1)+'</small><span>'+t+'</span>'+icon('abrir',17)+'</button>').join('')+'</div>'+guiada+'</div>'+
   '<div class="mapa"><img class="edificio" fetchpriority="high" src="plano.webp" alt="Maqueta del museo con seis galerías y un jardín">'+posiciones.map(([x,y],i)=>'<button style="left:'+x+'%;top:'+y+'%" class="pin" data-sala="'+i+'" aria-label="Entrar en '+salas[i][1]+'"><span>'+dos(i+1)+'</span></button>').join('')+'</div>'
  // En la maqueta también se puede elegir tocando la habitación misma.
  const recintos=[
    '29% 36%,51% 42%,45% 72%,24% 64%',
    '36% 17%,57% 23%,51% 42%,29% 36%',
    '57% 23%,77% 30%,72% 51%,51% 42%',
    '16% 9%,36% 17%,29% 36%,10% 29%',
    '51% 42%,72% 51%,65% 81%,45% 72%',
    '10% 29%,29% 36%,24% 64%,3% 56%',
    '77% 25%,98% 30%,84% 90%,65% 81%,72% 51%'
  ]
  recintos.forEach((poligono,i)=>{
    const zona=document.createElement('span')
    zona.className='zona'
    zona.style.clipPath='polygon('+poligono+')'
    zona.onclick=()=>$$('.pin')[i].click()
    zona.onmouseenter=()=>marcar(String(i))
    zona.onmouseleave=()=>marcar(null)
    $('.mapa').append(zona)
  })
  const botones=$$('[data-sala]:not([data-guia])',hero)
  function marcar(n){botones.forEach(el=>el.classList.toggle('destacada',el.dataset.sala===n))}
  botones.forEach(el=>{
    el.onmouseenter=el.onfocus=()=>marcar(el.dataset.sala)
    el.onmouseleave=el.onblur=()=>marcar(null)
  })
}

let suspender=()=>{}, reanudar=()=>{}
function hacerObra(){
  const obra=window.abrirObra({hero,porRef,salas,icon,icono,esc,verSalas,reduccion})
  suspender=obra.suspender
  reanudar=obra.reanudar
}

let experiencia
if(vivo){
  hacerVestibulo()
  experiencia=window.abrirVestibulo({hero,main,cabecera,marca,verObras,icon,icono,porRef,secciones,esc,reduccion})
  suspender=()=>experiencia.pausar(true)
  reanudar=()=>experiencia.pausar(false)
}
if (vista==='maqueta') hacerMaqueta()
if (vista==='obra') hacerObra()

function abrirPanel(clase,titulo,contenido){
  panel.className=clase
  panel.scrollTop=0
  panel.innerHTML='<div class="linea"><h2 id="nombrePanel">'+titulo+'</h2>'+icono('cerrar','Cerrar','data-cerrar')+'</div>'+contenido
  if(!panel.open)panel.showModal()
  $('[data-cerrar]', panel).focus({preventScroll:true})
}
function menu(){
  const mas=[
    ['../index.html#/imagenes','Archivo fotográfico'],
    ['../index.html#/exposicion-3d','Recorridos en 3D'],
    ['../Detalles.html','68 obras en detalle'],
    ['../Jardin.html','Jardín y fauna'],
    ['../Abrir.html#salas','Vistas de estudio'],
    ['../Abrir.html#enric-y-floki','Enric y Floki'],
    ['../Caminar.mp4','Cómo recorrer el museo']
  ]
  const fila=([url,nombre])=>'<a href="'+url+'">'+nombre+icon('abrir',16)+'</a>'
  abrirPanel('lateral','Menú','<div class="atajos">'+verSalas+verObras+'</div><nav>'+
    secciones.map(([ruta,nombre])=>fila(['../index.html#/'+ruta,nombre])).join('')+
    mas.map(fila).join('')+'</nav><a class="texto" href="#archivo" data-cerrar>Enric y su obra '+icon('bajar',17)+'</a>')
}
function todas(){
  abrirPanel('salones','Salas 3D','<div class="salonesGrid">'+salas.map(([id,nombre],i)=>
  '<button data-sala="'+i+'"><img src="'+baseCartel+id+'.webp" alt=""><span>'+nombre+icon('abrir',16)+'</span></button>').join('')+'</div>'+guiada)
}

const {catalogo,fotografia}=window.crearGaleriaES({
  obras,porRef,panel,ficha,abrirPanel,icon,icono,esc,reduccion,verEnSala,
  seleccionPortada:()=>experiencia?.seleccion||window.seleccionObraES||obras
})

// El motor del museo conserva el recorrido, los ajustes y el movimiento.
// Se crea al entrar y se libera al salir para no mantener dos escenas WebGL.
let retorno=null,visitaAbierta=null
function verEnSala(obra,boton){
  if(visitaAbierta){
    // Preparar el nuevo encuadre detrás de la misma fotografía. La sala
    // anterior y su selector de visita no deben volver a estar a la vista.
    const visor=visitaAbierta.contentWindow
    if(boton.hasAttribute('aria-busy'))return
    boton.setAttribute('aria-busy','true')
    const limite=setTimeout(cancelar,25000)
    function cancelar(){
      clearTimeout(limite)
      boton.removeAttribute('aria-busy')
      visor.removeEventListener('sala-dibujada',mostrarObra)
      ficha.removeEventListener('close',cancelar)
    }
    function mostrarObra(e){
      if(e.detail!==obra.ref)return
      cancelar()
      if(!ficha.open||!$('.enlaceFicha',ficha).hash.endsWith('/'+obra.id))return
      ficha.close()
      panel.close()
    }
    ficha.addEventListener('close',cancelar,{once:true})
    visor.addEventListener('sala-dibujada',mostrarObra)
    visor.postMessage({type:'museum-cmd',action:'set-paused',paused:false},location.origin)
    visor.postMessage({type:'museum-cmd',obra:obra.ref},location.origin)
    return
  }
  const indice=obra.serie==='Intervenciones en el entorno'?6:
    obra.serie==='Formas orgánicas'?1:obra.serie==='Planos curvos y volúmenes abiertos'?2:
    salas.findIndex(s=>s[2]===obra.tipo)
  retorno=boton
  visitar(indice,false,obra)
}
function visitar(i,acompanada,obra){
  const [ruta,titulo]=salas[i]
  const modo=obra?'sola&obra='+encodeURIComponent(obra.ref):
    acompanada?'acompanada':(experiencia?.modo()||'personaje')+'&elegir=1'
  const src='ligera/Visita.html?v=paso14&autoenter=1&general=1&embed=1&visita='+modo+(viaje?.ahorro?'&ahorro=1':'')+'#'+ruta
  const codigos=['gallery','organic','curvos','mobiles','paintings','drawings','garden']
  const grupos={Escultura:'55 esculturas','Móviles':'33 móviles',Pintura:'76 pinturas',Dibujo:'53 dibujos'}
  let actual=i
  if(!obra&&panel.open)panel.close()
  suspender()
  const modal=document.createElement('dialog')
  modal.className='visita'
  modal.setAttribute('aria-label',titulo+' en 3D')
  modal.innerHTML='<div class="barra"><button class="texto volver">'+icon('volver',18)+(obra?' Volver':' Portada')+'</button>'+
   '<nav class="otras" aria-label="Otras salas de escultura">'+[0,1,2,6].map(k=>'<button data-espacio="'+k+'">'+(k===6?'Jardín':salas[k][1])+'</button>').join('')+'</nav>'+
   '<div class="grupo"><label class="salto">'+icon('cubo',17)+'<span></span><select aria-label="Cambiar de sala" disabled>'+salas.map((s,k)=>'<option value="'+k+'">'+s[1]+'</option>').join('')+'</select></label>'+
   '<button class="texto sencillo"></button></div></div><div class="cargando" role="status"><img alt=""><span>Entrando en '+titulo+'…</span></div>'
  const frame=document.createElement('iframe')
  visitaAbierta=frame
  if(obra){
    $('.cargando',modal).remove()
    modal.classList.add('desdeObra')
    retorno.setAttribute('aria-busy','true')
  }else $('.cargando img',modal).src=baseCartel+ruta+'.webp'
  frame.title='Visita 3D · '+titulo
  frame.allow='fullscreen'
  const selector=$('.salto select',modal)
  const botonFotos=$('.sencillo',modal)
  function reflejar(k){
    actual=k
    const [,nombre,tipo]=salas[k]
    const esculturas=tipo==='Escultura'
    $('.otras',modal).hidden=!esculturas
    $$('[data-espacio]',modal).forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.espacio===k)))
    selector.value=String(k)
    $('.salto span',modal).textContent=esculturas?'Escultura':k===6?'Jardín':nombre
    botonFotos.innerHTML=icon('cuadro',16)+'<span>'+(tipo?'Ver '+grupos[tipo]:'Álbum y vídeo')+'</span>'
    frame.title='Visita 3D · '+nombre
    modal.setAttribute('aria-label',frame.title)
  }
  reflejar(i)
  function cambiar(k){
    if(k===actual||selector.disabled)return
    frame.contentWindow.postMessage({type:'museum-cmd',space:codigos[k],autoenter:true},location.origin)
    reflejar(k)
  }
  selector.onchange=()=>cambiar(+selector.value)
  $$('[data-espacio]',modal).forEach(b=>b.onclick=()=>cambiar(+b.dataset.espacio))
  document.body.append(modal)
  modal.setAttribute('aria-busy','true')
  modal.showModal()
  frame.src=src
  modal.append(frame)
  const listo=e=>{
    if(e.origin!==location.origin||e.source!==frame.contentWindow)return
    if(e.data?.type==='sin-webgl'||e.data?.type==='museum-ready'){mostrar();return}
    if(e.data?.type!=='museum-state')return
    const k=codigos.indexOf(e.data.space)
    if(k!==-1){
      if(actual!==k)reflejar(k)
      selector.disabled=false
      if(!obra)mostrar()
    }
  }
  const mostrar=()=>{
    clearTimeout(tarda)
    if(!modal.hasAttribute('aria-busy'))return
    const fondo=$('.cargando',modal)
    if(fondo&&!reduccion.matches){
      fondo.animate([{opacity:1},{opacity:0}],{duration:350,easing:'ease-out'}).onfinish=()=>fondo.remove()
    }else fondo?.remove()
    modal.removeAttribute('aria-busy')
    if(obra)retorno?.removeAttribute('aria-busy')
  }
  window.addEventListener('message',listo)
  let tarda=setTimeout(mostrar,obra?26000:15000)

  function volver(){
    if(visitaAbierta===frame)visitaAbierta=null
    window.removeEventListener('message',listo)
    clearTimeout(tarda)
    modal.remove()
    if(obra)retorno?.removeAttribute('aria-busy')
    reanudar()
    if(!panel.open||ficha.open)retorno?.focus({preventScroll:true})
    retorno=null
  }
  modal.onclose=volver
  $('.volver',modal).onclick=()=>modal.close()
  botonFotos.onclick=()=>{
    if(ficha.open&&actual!==6){
      modal.close()
      ficha.close()
      catalogo(salas[actual][2])
      return
    }
    if(actual!==6&&modal.hasAttribute('aria-busy')){
      modal.close()
      catalogo(salas[actual][2])
      return
    }
    // Evitar que el visor recupere el foco al terminar de cambiar de sala.
    const escena=frame.contentDocument?.documentElement
    const inerte=escena?.inert
    if(escena)escena.inert=true
    frame.inert=true
    frame.contentWindow.postMessage({type:'museum-cmd',action:'set-paused',paused:true},location.origin)
    function reanudarSala(){
      frame.inert=false
      if(escena)escena.inert=inerte
      frame.contentWindow?.postMessage({type:'museum-cmd',action:'set-paused',paused:false},location.origin)
      if(modal.open&&!panel.open)botonFotos.focus({preventScroll:true})
    }
    if(actual===6){
      const album=document.createElement('dialog')
      album.className='visita'
      album.setAttribute('aria-label','Álbum del jardín')
      album.innerHTML='<div class="barra"><button data-cerrar class="texto">'+icon('volver',17)+' Volver al jardín</button><a class="texto" href="../index.html#/jardin">Jardín de las Lagartijas '+icon('abrir',14)+'</a></div><iframe title="Álbum y vídeo" src="ligera/Jardin.html" allow="fullscreen"></iframe>'
      document.body.append(album)
      album.onclose=()=>{
        album.remove()
        reanudarSala()
      }
      album.showModal()
    }else{
      panel.addEventListener('close',reanudarSala,{once:true})
      catalogo(salas[actual][2])
    }
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a[data-cerrar]')
  if(!b)return
  const d=b.dataset
  if('cerrar' in d)b.closest('dialog').close()
  if(d.accion==='menu')menu()
  if(d.accion==='catalogo')catalogo(d.filtro||'')
  if(d.accion==='salas')todas()
  if(d.ref)fotografia(d.ref)
  if(d.sala!=null&&!('puerta' in d)){
    retorno=b.closest('dialog')?$('.menu'):b
    visitar(Number(d.vista||d.sala),'guia' in d)
  }
})
// El catálogo también puede abrirse encima de la visita 3D.
// El primer Escape vacía una búsqueda activa y el siguiente cierra solo la capa superior.
for(const modal of [panel,ficha]) modal.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||e.isComposing)return
  if(e.target.matches('input[type="search"]')&&e.target.value)return
  e.preventDefault()
  e.stopPropagation()
  modal.close()
})
for(const modal of [panel,ficha]) modal.addEventListener('click',e=>{
  if(e.target!==modal)return
  const r=modal.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
})
})()
