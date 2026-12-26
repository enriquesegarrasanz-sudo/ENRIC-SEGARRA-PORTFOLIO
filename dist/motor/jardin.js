/* Fotografías, ampliación y capítulos del vídeo local. */
;(()=>{
 const id=s=>document.getElementById(s)
 const {vistas,horas,fauna,estudio,salto,video}=JSON.parse(id('datos').textContent)
 const visor=id('visor'),cine=id('cine'),pelicula=cine.querySelector('video')
 const paisaje=id('paisaje'),entrada=document.querySelector('[data-entrada]')
 const medios=new Map()
 const numero=i=>String(i+1).padStart(2,'0')
 let vista=0,hora='day',sujeto=null,serie=fauna
 function cargar(img,src,alt){
  img.alt=alt
  img.dataset.pendiente=src
  if(img.getAttribute('src')===src)return
  // Decodificar primero para que al cambiar de luz no se vea un fondo vacío.
  let p=medios.get(src)
  if(!p){
   const f=new Image()
   f.src=src
   p=f.decode().catch(()=>{})
   medios.set(src,p)
  }
  p.then(()=>{if(img.dataset.pendiente===src)img.src=src})
 }
 const nombreVista=()=>vistas[vista].lugar+' · '+horas[hora]
 function situar(){
  const item=vistas[vista]
  const src=item.fotos[hora]
  cargar(paisaje,src,item.alt+' · '+horas[hora])
  const h=hora==='night'?'?hora=noche':hora==='sunset'?'?hora=atardecer':''
  entrada.href='Visita.html'+h+(h?'&':'?')+'rincon='+item.rincon+'#jardin'
  id('cuenta').textContent=numero(vista)+' / '+numero(vistas.length-1)
  id('lugar').textContent=item.lugar
  id('mirar').setAttribute('aria-label','Ampliar · '+nombreVista())
  document.querySelectorAll('[data-hora]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hora===hora)))
 }
 function enfocar(){
  limpiarDetalle()
  const esVista=sujeto==null,d=esVista?vistas[vista]:serie[sujeto]
  id('guardar').href=esVista?d.fotos[hora]:d.archivo
  id('guardar').setAttribute('aria-label','Descargar · '+(esVista?nombreVista():d.nombre))
  id('enunciado').textContent=esVista?nombreVista():numero(sujeto)+' / '+numero(serie.length-1)+'　'+d.nombre
  cargar(id('original'),esVista?d.fotos[hora]:d.foto,d.alt)
  id('seguir').href=esVista?entrada.href:d.href
  id('seguir').querySelector('span').textContent=esVista||serie===estudio?'Entrar en 3D':'Seguir en 3D'
  id('movimiento').dataset.video=d.toma
 }
 function paso(n){
  if(visor.open&&sujeto!=null)sujeto=(sujeto+n+serie.length)%serie.length
  else{
   vista=(vista+n+vistas.length)%vistas.length
   situar()
  }
  if(visor.open)enfocar()
 }
 function mostrar(i,lista=fauna){
  serie=lista
  sujeto=i
  enfocar()
  visor.showModal()
 }
 id('mirar').addEventListener('click',()=>mostrar(null))
 document.querySelectorAll('[data-fauna]').forEach(b=>b.addEventListener('click',()=>mostrar(+b.dataset.fauna)))
 document.querySelectorAll('[data-lamina]').forEach(b=>b.addEventListener('click',()=>mostrar(+b.dataset.lamina,estudio)))
 document.querySelectorAll('.prev,.next').forEach(b=>b.addEventListener('click',()=>paso(b.matches('.prev')?-1:1)))
 document.querySelectorAll('[data-hora]').forEach(b=>b.addEventListener('click',()=>{hora=b.dataset.hora;situar()}))
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||cine.open||!['ArrowRight','ArrowLeft'].includes(e.key))return
  const n=e.key==='ArrowRight'?1:-1
  if(!visor.open&&e.target.matches('[data-hora]')){
   const botones=Array.from(document.querySelectorAll('[data-hora]'))
   const sig=botones[(botones.indexOf(e.target)+n+botones.length)%botones.length]
   sig.focus();sig.click()
  }else if(visor.open||e.target.closest('.vista,#mirar'))paso(n)
  else return
  e.preventDefault()
 })
 for(const dialogo of [visor,cine]){
  dialogo.querySelector('.cerrar').onclick=()=>dialogo.close()
  dialogo.addEventListener('click',e=>{if(e.target===dialogo)dialogo.close()})
 }
 function deslizar(el){
  let x=0,y=0,activo=false,hasta=0
  el.addEventListener('touchstart',e=>{
   activo=e.touches.length===1
   if(activo){x=e.touches[0].clientX;y=e.touches[0].clientY}
  },{passive:true})
  el.addEventListener('touchend',e=>{
   if(!activo||e.touches.length)return
   activo=false
   const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y
   if(Math.abs(dx)>Math.max(46,Math.abs(dy)*1.6)){
    hasta=performance.now()+360;paso(dx<0?1:-1)
   }
  },{passive:true})
  el.addEventListener('click',e=>{
   if(e.detail&&performance.now()<hasta){e.stopImmediatePropagation();e.preventDefault()}
  },true)
 }
 deslizar(id('mirar'))
 // Mantener el motivo que se está ampliando bajo el cursor o entre los dedos.
 const caja=visor.querySelector('.imagen'),lamina=id('original'),lente=id('lente')
 const dedos=new Map()
 let k=1,tx=0,ty=0,origen
 const limitar=(n,v)=>Math.max(-v,Math.min(v,n))
 function mostrarDetalle(){
  const ratio=(lamina.naturalWidth||2640)/(lamina.naturalHeight||1650)
  const w=caja.clientWidth,h=caja.clientHeight
  const ancho=Math.min(w,h*ratio),alto=ancho/ratio
  tx=limitar(tx,Math.max(0,(ancho*k-w)/2))
  ty=limitar(ty,Math.max(0,(alto*k-h)/2))
  lamina.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+k+')'
  lente.setAttribute('aria-label',k>1?'Ajustar la imagen':'Acercar la imagen')
  lente.setAttribute('aria-pressed',String(k>1))
  caja.classList.toggle('cerca',k>1)
 }
 function limpiarDetalle(){
  k=1;tx=0;ty=0;dedos.clear();origen=null
  mostrarDetalle()
 }
 function cambiar(n,x=0,y=0,dx=0,dy=0){
  const nuevo=Math.min(6,Math.max(1,n)),f=nuevo/k
  tx=x+(tx-x)*f+dx;ty=y+(ty-y)*f+dy
  k=nuevo;mostrarDetalle()
 }
 function alternar(x=0,y=0){
  cambiar(k>1?1:caja.clientWidth<660?2.75:1.9,x,y)
 }
 lente.onclick=()=>alternar()
 function punto(e){
  const b=caja.getBoundingClientRect()
  return {x:e.clientX-b.left-b.width/2,y:e.clientY-b.top-b.height/2}
 }
 caja.onpointerdown=e=>{
  if(e.button!==0||dedos.size===2)return
  const p=punto(e)
  caja.setPointerCapture(e.pointerId)
  dedos.set(e.pointerId,p)
  origen=dedos.size===1?{...p,k,dist:0}:null
 }
 function pinza(){
  const [a,b]=dedos.values()
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(4,Math.hypot(a.x-b.x,a.y-b.y))}
 }
 caja.onpointermove=e=>{
  if(!dedos.has(e.pointerId))return
  const p=punto(e),ant=dedos.get(e.pointerId)
  if(dedos.size===2){
   const u=pinza()
   dedos.set(e.pointerId,p)
   const v=pinza()
   cambiar(k*v.d/u.d,u.x,u.y,v.x-u.x,v.y-u.y)
  }else{
   if(origen)origen.dist=Math.max(origen.dist,Math.hypot(p.x-origen.x,p.y-origen.y))
   if(k>1)cambiar(k,0,0,p.x-ant.x,p.y-ant.y)
   dedos.set(e.pointerId,p)
  }
 }
 caja.onpointerup=e=>{
  if(!dedos.delete(e.pointerId)||dedos.size||!origen)return
  const p=punto(e),dx=p.x-origen.x,dy=p.y-origen.y
  if(origen.k===1&&Math.abs(dx)>Math.max(45,Math.abs(dy)*1.6))paso(dx<0?1:-1)
  else if(origen.dist<8&&Math.hypot(dx,dy)<8)alternar(p.x,p.y)
  origen=null
 }
 caja.onpointercancel=caja.onlostpointercapture=e=>{if(dedos.delete(e.pointerId))origen=null}
 caja.onwheel=e=>{
  if(e.ctrlKey||e.metaKey)return
  e.preventDefault()
  const p=punto(e)
  cambiar(k*Math.exp(-limitar(e.deltaY*.0025,1.3)),p.x,p.y)
 }
 visor.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||cine.open)return
  if(e.key==='+'||e.key==='=')cambiar(k*1.35)
  else if(e.key==='-')cambiar(k/1.35)
  else if(e.key==='0')limpiarDetalle()
  else if(k>1&&e.target===caja&&e.key.startsWith('Arrow')){
   const dir={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
   if(dir)cambiar(k,0,0,dir[0]*64,dir[1]*64)
  }else return
  e.preventDefault();e.stopPropagation()
 })
 lamina.onload=mostrarDetalle
 addEventListener('resize',()=>{if(visor.open)mostrarDetalle()})
 visor.addEventListener('close',limpiarDetalle)
 // Mantener una alternativa visible si el navegador no puede reproducir MP4.
 const alternativa=document.createElement('p')
 alternativa.setAttribute('role','status')
 alternativa.hidden=true
 alternativa.className='alternativa'
 let ultimoCapitulo
 pelicula.after(alternativa)
 function falloVideo(){
  const enlace=document.createElement('a')
  enlace.href=pelicula.src
  enlace.textContent='Abrir el vídeo del paseo'
  const reintentar=document.createElement('button')
  reintentar.type='button'
  reintentar.textContent='Reintentar'
  reintentar.onclick=()=>ver(ultimoCapitulo)
  alternativa.replaceChildren('No se pudo reproducir el vídeo.',reintentar,enlace)
  alternativa.hidden=false
  pelicula.hidden=true
 }
 pelicula.addEventListener('error',falloVideo)
 pelicula.addEventListener('playing',()=>{alternativa.hidden=true;pelicula.hidden=false})
 function ver(toma){
  if(!cine.open)cine.showModal()
  ultimoCapitulo=toma
  if(pelicula.error||pelicula.hidden){
   alternativa.hidden=true
   pelicula.hidden=false
   pelicula.load()
   pelicula.focus()
  }
  pelicula.currentTime=salto[toma]||0
  const inicio=pelicula.play()
  if(inicio)inicio.catch(error=>{
   if(cine.open&&error.name==='NotSupportedError')falloVideo()
  })
 }
 document.querySelectorAll('.ver').forEach(a=>a.addEventListener('click',e=>{
  if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!video)return
  e.preventDefault();ver(a.dataset.video)
 }))
 document.querySelectorAll('[data-capitulo]').forEach(b=>b.addEventListener('click',()=>ver(b.dataset.capitulo)))
 cine.addEventListener('close',()=>pelicula.pause())
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pelicula.pause()})
 addEventListener('pagehide',()=>pelicula.pause())
 situar()
})()
