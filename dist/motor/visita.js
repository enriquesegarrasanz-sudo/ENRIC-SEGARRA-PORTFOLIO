(() => {
'use strict'
const interior=window.parent!==window&&new URLSearchParams(location.search).has('interior')
if(interior)document.documentElement.classList.add('interior')
const $=(s,p=document)=>p.querySelector(s),all=(s,p=document)=>[...p.querySelectorAll(s)]
const {salas:rooms,obras:works,series}=window.museo
const main=$('main'),pop=$('#popup'),zview=$('#zoomView'),say=msg=>{$('#announce').textContent=msg}
const ids=rooms.flatMap(r=>r.ids)
const two=n=>String(n).padStart(2,'0'),room=n=>rooms.find(r=>r.num==n)||rooms[0]
const roomPath=n=>'#sala/'+n,itemPath=k=>'#obra/'+k,key=n=>'sala-'+two(n)
const thumb=k=>'motor/mini/'+k+'.webp',print=k=>'motor/laminas/'+k+'.webp'
const svg=n=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><use href="#i-'+n+'"></use></svg>'
const icon=(n,t,id='',cls='round')=>'<button type="button" class="'+cls+'" '+(id?'id="'+id+'"':'')+' title="'+t+'" aria-label="'+t+'">'+svg(n)+'</button>'
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const back=(where,label,cls='plain')=>'<a class="'+cls+'" href="'+where+'" data-back>'+svg('left')+label+'</a>'
const link=(where,label,cls='cta',ico='right')=>'<a class="'+cls+'" href="'+where+'">'+label+svg(ico)+'</a>'
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
let cur=room(1),path,source='',page='',mode='',photoIndex=0,comparison=0,active,shut=()=>{},action=()=>{},resetZoom=()=>{},timestamp=0
let marks=true,lastIndex={salas:-1,obras:-1},query='',visits=0
const uri=()=>location.hash||roomPath(1)
history.scrollRestoration='manual'
function prepare(target,from){
 const data=history.state||{}
 history.replaceState({...data,scroll:window.scrollY,focus:from?.id,index:from?all('main a').indexOf(from):-1},'',location.href)
 const state={origin:path,room:cur.num,group:page==='galeria'||page==='obras'?path.split('/')[1]:data.group,fromIndex:target.startsWith('#obra/')&&(page==='obras'?path:page==='obra'&&data.fromIndex)||false}
 if(target.startsWith('#obras')&&page!=='obra')query=''
 history.pushState(state,'',target);show()
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]')
 if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
 e.preventDefault()
 const t=a.getAttribute('href')
 if(t==='#visita'){main.focus();return}
 if(a.hasAttribute('data-back')&&history.state?.origin===t){history.back();return}
 if(t===path){scrollTo(0,0);main.focus({preventScroll:true});return}
 prepare(t,a)
})
addEventListener('popstate',()=>show(true))
addEventListener('hashchange',()=>{if(uri()!==path)show(true)})
function show(restored=false){
 shut();shut=()=>{};action=()=>{};timestamp++
 pop.close();zview.close()
 path=uri()
 const [type,id]=path.slice(1).split('/'),st=history.state||{}
 source=st.origin||'';page=type
 if(type==='sala')cur=room(id)
 else if(type==='obra'&&works[id])cur=room(works[id].room)
 else if(st.room)cur=room(st.room)
 document.querySelectorAll('.bar a').forEach(a=>a.removeAttribute('aria-current'))
 mode='';active=null;photoIndex=comparison=0
 if(type==='galeria'&&galleries.find(g=>g.id===id))gallery(galleries.find(g=>g.id===id))
 else if(type==='salas'||type==='obras'||type==='galeria')atlas(type==='galeria'?'salas':type)
 else if(type==='obra'&&works[id])detail(works[id])
 else if(type==='enric-y-floki')guides()
 else {page='sala';showRoom(cur)}
 const on=$('#'+({salas:'navrooms',galeria:'navrooms',obras:'navworks','enric-y-floki':'navguides'}[page]||'absent'))
 if(on)on.setAttribute('aria-current','page')
 const heading=$('h1',main).textContent
 document.title=heading+' · Enric Segarra'
 if(visits++)say((page==='sala'?'Sala '+cur.num+'. ':'')+heading)
 const target=restored&&(st.focus?document.getElementById(st.focus):all('main a')[st.index])
 if(visits>1)(target||main).focus({preventScroll:true})
 scrollTo(0,restored?st.scroll||0:0)
}
function aux(){
 return '<footer class="aux"><a class="plain" href="index.html">'+svg('left')+'Volver a la web</a><button class="plain" id="about">'+svg('info')+'Sobre la visita</button><a class="plain" href="#obras">'+svg('grid')+'Índice de obras</a></footer>'
}
function about(){
 openPop('Sobre la visita','<p>Recorre las salas de Enric Segarra i Garibo a tu ritmo. Selecciona una obra en la imagen o en la lista para verla de cerca. En «Galerías» puedes ir directamente a cualquier sala.</p><h3>Mirar desde otro ángulo</h3><p>En «Girar en 3D» arrastra con el ratón o con un dedo. Cuando veas «Comparar», mueve la línea para ver la foto y el modelo desde un ángulo similar.</p><h3>Teclado</h3><p>Tabulador recorre los controles. Las flechas cambian de sala o de obra. En la vista 3D usa las flechas para girar y las teclas + y − para acercar o alejar. Escape cierra la vista activa.</p><h3>Sobre las imágenes</h3><p>La exposición reúne obras tridimensionales. Las vistas de sala son montajes virtuales. Las formas y el color se interpretaron a partir del archivo fotográfico. Las medidas son provisionales. Los nombres de las salas y las descripciones sirven para orientar la visita.</p>')
}
function openPop(title,html){
 pop.innerHTML='<header class="spread"><h2 id="popTitle">'+title+'</h2>'+icon('close','Cerrar','closePop','xbutton')+'</header><div class="copy">'+html+'</div>'
 $('#closePop').onclick=()=>pop.close();pop.showModal();pop.scrollTop=0
}
pop.addEventListener('click',e=>{if(e.target===pop&&e.clientX>=0){const r=pop.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)pop.close()}})
function showRoom(r){
 const g=parent(r,history.state?.group),idx=rooms.indexOf(r),next=rooms[idx+1],prev=rooms[idx-1],len=rooms.length
 const target=(k,i)=>{
  let [x,y,a,b]=r.picks[k],cx=(x+a)/2,top=Math.max(.045,y-.027),bottom=Math.min(.938,b+.104)
  const h=(bottom-top)*100,w=clamp((a-x+.074)*100,10,26)
  return '<a data-item="'+k+'" id="point'+i+'" class="target" aria-label="Ver '+esc(works[k].titulo)+'" href="'+itemPath(k)+'" style="--x:'+100*cx+'%;--y:'+top*100+'%;--h:'+h+'%;--w:'+w+'%"><span>'+(i+1)+'</span></a>'
 }
 const row=(k,i)=>'<li><a id="row'+i+'" class="row" data-item="'+k+'" href="'+itemPath(k)+'"><span class="order">'+(i+1)+'</span><img src="'+thumb(k)+'" alt=""><span>'+esc(works[k].titulo)+'</span>'+svg('next')+'</a></li>'
 main.innerHTML='<article class="room"><div class="scene"><img src="'+print(key(r.num))+'" alt="Sala '+r.title+' con '+r.ids.length+' obras" fetchpriority="high"><div id="spots">'+r.ids.map(target).join('')+'</div><div class="tools">'+icon('eye','Ocultar números','eye')+icon('large','Ampliar la sala','expand')+'</div></div>'+
 '<section class="panel" data-n="'+r.ids.length+'"><div class="rtitle">'+crumb(r,g)+'<h1>'+r.title+'</h1></div><p class="sub">'+r.desc+'</p><p class="instructions">Elige una obra en la sala o en la lista.</p><ol class="cards">'+r.ids.map(row).join('')+'</ol></section>'+
 '<nav class="pager" aria-label="Recorrido">'+(prev?back(roomPath(prev.num),'Anterior'):'<a href="#salas" class="plain">'+svg('grid')+'Galerías</a>')+
 '<div class="progress"><span><strong>'+('Visita · '+(idx+1))+'</strong> de '+len+'</span><i style="--w:'+100*(idx+1)/len+'%"></i></div>'+
 (next?link(roomPath(next.num),'<span>Siguiente<span class="wide"> sala</span></span>'):link('#salas','Todas las salas'))+'</nav></article>'+aux()
 const highlight=(id,on)=>all('[data-item="'+id+'"]').forEach(el=>el.classList.toggle('hot',on))
 all('[data-item]').forEach(t=>{
  const id=t.dataset.item
  t.onpointerenter=()=>highlight(id,true);t.onpointerleave=()=>highlight(id,false)
  t.onfocus=()=>highlight(id,true);t.onblur=()=>highlight(id,false)
 })
 const toggle=()=>{
  const b=$('#eye')
  $('#spots').hidden=!marks;b.title=marks?'Ocultar números':'Mostrar números';b.setAttribute('aria-label',b.title)
  b.setAttribute('aria-pressed',String(marks))
 }
 toggle()
 $('#eye').onclick=()=>{marks=!marks;toggle()}
 $('#expand').onclick=()=>lightbox(r.img,r.title)
 $('#about').onclick=about
 action=k=>{if(k==='ArrowLeft'&&prev)prepare(roomPath(prev.num));if(k==='ArrowRight'&&next)prepare(roomPath(next.num))}
}
const normalized=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
const galleries=[
 {id:'blanca',name:'Galería blanca',desc:'Del hueco en la piedra a las chapas curvadas y los objetos de taller.',cover:1,
  sections:[['Formas orgánicas',[1,2]],['Planos curvos',[3,4,5,6]],['Ensamblajes',[7,8,9,10]]],has:w=>w.sec<3},
 {id:'moviles',name:'Móviles',desc:'Corcho, varilla y objetos suspendidos. El recorrido continúa entre los árboles.',cover:11,
  sections:[['Corcho y varilla',[11,12]],['Objetos en suspensión',[13,14,15,16]],['Móviles en el jardín',[17,18,19,20,21,22,23]]],has:w=>w.id.startsWith('mov-')},
 {id:'jardin',name:'Jardín de las Salamandras',desc:'Un paseo al aire libre inspirado en las fotografías del Jardín de las Lagartijas.',cover:17,
  sections:[['Móviles entre las ramas',[17,18,19]],['Recorridos de color',[20,21,22]],['Intervenciones',[23,24,25]]],has:w=>w.sec>=4}
].map(g=>{
 const list=g.sections.map(([t,ns])=>[t,rooms.filter(r=>ns.includes(r.num))]).filter(([,rs])=>rs.length)
 return {...g,sections:list,rooms:list.flatMap(([,rs])=>rs),works:ids.filter(k=>g.has(works[k]))}
}).filter(g=>g.rooms.length)
const parent=(r,preferred)=>galleries.find(g=>g.id===preferred&&g.rooms.includes(r))||galleries.find(g=>g.id===(r.sec<3?'blanca':r.sec===3?'moviles':'jardin'))
const galleryPath=g=>'#galeria/'+g.id
const crumb=(r,g)=>'<div class="expo over"><a href="'+galleryPath(g)+'">'+g.name+'</a><span> / </span><span>Sala '+two(r.num)+'</span></div>'
const stats=g=>g.rooms.length+(g.rooms.length===1?' sala':' salas')+' · '+g.works.length+' obras'
function galleriesIndex(){
 const card=g=>{
  const cover=g.rooms.find(r=>r.num===g.cover)||g.rooms[0]
  return '<section class="wing"><a id="open-'+g.id+'" href="'+galleryPath(g)+'"><img class="entrance" src="'+print(key(cover.num))+'" alt=""><div class="over">'+stats(g)+'</div><div class="spread"><h2>'+g.name+'</h2>'+svg('right')+'</div><p class="sub">'+g.desc+'</p></a><div class="wing-list">'+g.sections.map(([title,rs],j)=>'<a class="spread" href="'+galleryPath(g)+'/'+(j+1)+'">'+title+svg('next')+'</a>').join('')+'</div></section>'
 }
 main.innerHTML='<article class="atlas"><div class="top"><div><p class="over">Exposición 3D · '+rooms.length+' salas · '+ids.length+' obras</p><h1>Galerías</h1></div>'+back(roomPath(cur.num),'Volver a la sala')+'</div><div class="wings" data-size="'+galleries.length+'">'+galleries.map(card).join('')+'</div></article>'+aux()
 $('#about').onclick=about
 action=k=>{if(k==='Escape')$('.top .plain').click()}
}
function gallery(g){
 const segment=Number(path.split('/')[2])||0
 const pick=g.sections[segment-1]
 const section=([title,rs])=>'<section class="collection"><h2>'+title+'</h2><div class="idxgrid roomgrid">'+rs.map(r=>'<a class="tile" href="'+roomPath(r.num)+'" id="to-'+key(r.num)+'"><img loading="lazy" src="'+thumb(key(r.num))+'" alt=""><div class="over">Sala '+two(r.num)+' · '+r.ids.length+' obras</div><div class="spread">'+r.title+svg('right')+'</div><p class="sub">'+r.ids.map(k=>esc(works[k].titulo)).join(' · ')+'</p></a>').join('')+'</div></section>'
 const pill=(n,text)=>'<a class="pill" aria-current="'+(n===(pick?segment:0)?'page':'false')+'" href="'+galleryPath(g)+(n?'/'+n:'')+'">'+text+'</a>'
 const first=(pick?pick[1]:g.rooms)[0]
 main.innerHTML='<article class="atlas wing-index"><div class="subnav">'+back('#salas','Todas las galerías')+link('#obras/'+g.id,g.works.length+' obras','plain','grid')+'</div>'+
 '<div class="spread heading"><div><h1>'+g.name+'</h1><p class="sub">'+g.desc+'</p></div>'+link(roomPath(first.num),'Entrar en sala '+two(first.num))+'</div>'+
 '<nav class="filters" aria-label="Apartados de la galería">'+pill(0,'Todas las salas')+g.sections.map(([t],i)=>pill(i+1,t)).join('')+'</nav>'+
 '<div id="results">'+(pick?[pick]:g.sections).map(section).join('')+'</div></article>'+aux()
 $('#about').onclick=about
 action=k=>{if(k==='Escape')$('.subnav .plain').click()}
}
function atlas(type){
 if(type==='salas')return galleriesIndex()
 const initial=galleries.findIndex(g=>g.id===path.split('/')[1])
 if(initial>=0||!history.state?.fromIndex)lastIndex.obras=initial
 const filter=(i,label)=>'<button class="pill" data-sec="'+i+'">'+label+'</button>'
 main.innerHTML='<article class="atlas"><div class="top"><h1>Obras</h1>'+back(source.startsWith('#galeria/')?source:roomPath(cur.num),source.startsWith('#galeria/')?'Volver a la galería':'Volver a la sala')+'</div><div class="filters" role="group" aria-label="Exposición">'+filter(-1,'Todas')+galleries.map((g,i)=>filter(i,g.name)).join('')+'</div>'+
 '<div class="filterbar"><label class="search">'+svg('find')+'<input id="query" type="search" aria-label="Buscar obra" autocomplete="off" placeholder="Buscar por nombre o código"></label><p class="sub" role="status" id="count"></p></div><div id="results"></div></article>'
 const area=$('#results')
 function draw(){
  const sel=lastIndex.obras,q=normalized(query),g=galleries[sel]
  all('.pill').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sec==sel))
  const visible=(g?g.works:ids).map(i=>works[i]).filter(w=>normalized([w.titulo,w.serie,w.id,room(w.room).title,room(w.room).label].join(' ')).includes(q))
  $('#count').textContent=visible.length+(visible.length===1?' obra':' obras')
  const tile=w=>'<a class="tile" id="to-'+w.id+'" href="'+itemPath(w.id)+'"><img loading="lazy" src="'+thumb(w.id)+'" alt=""><div class="over">'+w.id.toUpperCase()+' · Sala '+two(w.room)+'</div><div class="spread">'+esc(w.titulo)+svg('ahead')+'</div></a>'
  area.innerHTML=visible.length?'<div class="idxgrid">'+visible.map(tile).join('')+'</div>':'<div class="empty"><p>No se han encontrado obras con esa búsqueda.</p><button id="clear" class="plain">Ver todas las obras</button></div>'
  if($('#clear'))$('#clear').onclick=()=>{$('#query').value=query='';set(-1);$('#query').focus()}
 }
 function set(i){
  lastIndex.obras=i;path='#obras'+(i>=0?'/'+galleries[i].id:'')
  history.replaceState(history.state,'',path);draw()
 }
 $('#query').value=query;$('#query').oninput=e=>{query=e.target.value;draw()}
 all('.pill').forEach(b=>b.onclick=()=>set(+b.dataset.sec));draw()
 action=k=>{if(k==='Escape')$('.top .plain').click()}
}
// END_ROOMS
function lightbox(src,label){
 zview.innerHTML='<header class="spread"><h2 id="zoomTitle">'+esc(label)+'</h2><button class="plain" id="closeLarge">Cerrar'+svg('close')+'</button></header>'+
 '<div id="large" tabindex="0" aria-label="Vista ampliada. Usa las teclas más y menos y las flechas para explorar"><img alt="'+esc(label)+'" src="'+src+'"></div>'+
 '<div class="toolrow">'+icon('minus','Alejar','minus')+'<span id="level" aria-live="polite"></span>'+icon('plus','Acercar','plus')+'<button class="plain" id="resetLarge">'+svg('reset')+'Ajustar</button></div>'
 const frame=$('#large'),pic=$('#large img')
 let scale=1,tx=0,ty=0,moved=false,down=false
 const hold=new Map()
 const draw=()=>{
  const w=frame.clientWidth,h=frame.clientHeight
  const factor=Math.min(w/(pic.naturalWidth||w),h/(pic.naturalHeight||h))*scale
  const dx=Math.max(0,((pic.naturalWidth||w)*factor-w)/2),dy=Math.max(0,((pic.naturalHeight||h)*factor-h)/2)
  tx=clamp(tx,-dx,dx);ty=clamp(ty,-dy,dy)
  pic.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')'
  $('#level').textContent=Math.round(100*scale)+' %'
  frame.style.cursor=scale===1?'zoom-in':down?'grabbing':'grab'
  $('#minus').disabled=scale<=1;$('#plus').disabled=scale>=6
 }
 function zoom(f,x=0,y=0){
  const next=clamp(scale*f,1,6)
  tx=x+(tx-x)*(next/scale);ty=y+(ty-y)*(next/scale)
  scale=next;draw()
 }
 function local(e){
  const r=frame.getBoundingClientRect()
  return [e.clientX-r.left-r.width*.5,e.clientY-r.top-r.height*.5]
 }
 const dist=()=>{const [a,b]=hold.values();return a&&b?Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])):0}
 frame.onpointerdown=e=>{
  frame.setPointerCapture(e.pointerId);hold.set(e.pointerId,local(e));down=true;moved=hold.size>1
 }
 frame.onpointermove=e=>{
  if(!hold.has(e.pointerId))return
  const old=dist(),a=hold.get(e.pointerId),b=local(e)
  const dx=b[0]-a[0],dy=b[1]-a[1]
  if(!moved&&Math.hypot(dx,dy)<3)return
  moved=true;hold.set(e.pointerId,b)
  if(hold.size===1){tx+=dx;ty+=dy;draw()}
  if(hold.size===2)zoom(dist()/old)
 }
 frame.onpointerup=e=>{
  if(!moved&&hold.size===1)zoom(scale===1?2:1/scale,...local(e))
  hold.delete(e.pointerId);down=!!hold.size;draw()
 }
 frame.onlostpointercapture=e=>hold.delete(e.pointerId)
 frame.onwheel=e=>{e.preventDefault();zoom(Math.exp(-clamp(e.deltaY,-150,150)*.002),...local(e))}
 $('#minus').onclick=()=>zoom(.75);$('#plus').onclick=()=>zoom(1/.75);$('#resetLarge').onclick=()=>zoom(1/scale)
 $('#closeLarge').onclick=()=>zview.close()
 zview.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')zoom(1.3)
  if(e.key==='-')zoom(1/1.3)
  if(e.key.startsWith('Arrow')){e.preventDefault();tx+=e.key==='ArrowRight'?-44:e.key==='ArrowLeft'?44:0;ty+=e.key==='ArrowDown'?-44:e.key==='ArrowUp'?44:0;draw()}
 }
 const obs=new ResizeObserver(draw);obs.observe(frame);zview.onclose=()=>obs.disconnect()
 pic.onload=draw;zview.showModal();draw()
}
const stage='<figure class="stage"><img class="still" alt=""><div class="fill" id="mount" hidden></div><div id="compare" hidden><img alt="" id="original"><div id="cut"><span>↔</span></div><span class="tag photo">Foto</span><span class="tag model">3D</span><input id="slide" aria-label="Porcentaje de fotografía" type="range" min="0" max="100" step="1" value="50"></div><div id="message" role="status" hidden></div>'+icon('large','Ampliar imagen','expand','round floating')+'<div class="miniControls" hidden></div></figure>'
const tab=(v,ico,text)=>'<button data-view="'+v+'" class="tab" aria-pressed="false">'+svg(ico)+text+'</button>'
const message=t=>{const el=$('#message');if(el){el.textContent=t;el.hidden=!t}}
const still=(src,full,alt)=>{
 const image=$('img.still');image.alt=alt;image.src=src;image.hidden=false
 $('#expand').hidden=false;$('#expand').onclick=()=>lightbox(full,alt)
 image.onerror=()=>{if(image.getAttribute('src')!==full){image.src=full}else message('No se pudo abrir la imagen. Puedes ver las otras vistas de la obra.')}
}
function viewState(v){
 timestamp++;mode=v
 message('');window.escultura?.pause()
 all('[data-view]').forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.view===v)))
 for(const t of ['.miniControls','.thumbs','#compare','#expand','#mount','img.still','.parts','.luz-obra']){const el=$(t);if(el)el.hidden=true}
 const stage=$('.stage')
 stage.classList.toggle('viewer',v==='model'||v==='compare')
 $('#mount').hidden=!(v==='model'||v==='compare')
}
function controls(){
 let p=$('.miniControls');p.hidden=false
 p.innerHTML=icon('minus','Alejar','diminish')+icon('plus','Acercar','grow')+'<i class="between"></i><button class="plain" id="center">'+svg('reset')+'Centrar</button>'
 $('#diminish').onclick=()=>window.escultura.zoom(1/1.22)
 $('#grow').onclick=()=>window.escultura.zoom(1.22)
 $('#center').onclick=()=>window.escultura.reset()
}
async function loadView(w,v,c=null){
 const token=timestamp
 $('#mount').hidden=false;message('Preparando la vista 3D…')
 try{
  await window.escultura.show($('#mount'),w,c)
  if(token!==timestamp)return
  message('')
  if(!w.guide)window.escultura.panelLuz($('.luz-obra'))
  if(v==='model'){controls();if(w.guide){$('.parts').hidden=false}}
  if(v==='compare'){
   $('#compare').hidden=false
   $('#original').src=c.src;$('#original').alt='Fotografía original de '+w.titulo
   const update=()=>{const x=$('#slide').value;$('#original').style.clipPath='inset(0 '+(100-x)+'% 0 0)';$('#cut').style.left=x+'%';$('#slide').setAttribute('aria-valuetext',x+' % de fotografía')}
   $('#slide').oninput=update;update()
  }
 }catch(e){
  if(token!==timestamp)return
  console.error(e);message('El giro en 3D requiere un navegador con WebGL. Puedes seguir viendo las imágenes.')
  if(w.guide)still(print('saludo'),print('saludo'),'Enric y Floki')
  else still(print(w.id),w.img,w.titulo)
 }
}
function thumbs(paths,sel,kind,fn){
 const list=$('.thumbs');list.hidden=paths.length<2
 list.innerHTML=paths.map((src,i)=>'<button aria-pressed="'+(i===sel)+'" title="'+kind+' '+(i+1)+'" aria-label="'+kind+' '+(i+1)+'"><img loading="lazy" src="'+src+'" alt=""></button>').join('')
 const buttons=all('button',list)
 buttons.forEach((b,i)=>b.onclick=()=>{fn(i);const newB=all('button',list)[i];newB?.focus({preventScroll:true})})
 const box=$('.miniControls');box.hidden=paths.length<2
 box.innerHTML=icon('prev',kind+' anterior','goPrev')+'<span class="num">'+(sel+1)+' / '+paths.length+'</span>'+icon('next',kind+' siguiente','goNext')
 $('#goPrev').onclick=()=>{fn((sel-1+paths.length)%paths.length);$('#goPrev').focus({preventScroll:true})}
 $('#goNext').onclick=()=>{fn((sel+1)%paths.length);$('#goNext').focus({preventScroll:true})}
}
function selectView(w,v){
 viewState(v)
 const tip=$('.help'),k=w.id
 const grafito=v==='model'&&['mov-002','mov-003','mov-006','mov-009','mov-015','mov-020'].includes(w.id)
 $('.stage').classList.toggle('shade',w.sec===3&&v!=='archive'&&!grafito)
 $('.stage').classList.toggle('sky',w.sec>=4&&v==='model')
 if(v==='single'){
  still(print(k),w.img,w.titulo)
  tip.textContent=w.sec>=4&&w.fotos.length?'En «Vistas» encontrarás imágenes del archivo de Enric.':'Elige «Girar en 3D» para mirar la pieza desde cualquier ángulo.'
 }else if(v==='archive'){
  const entries=[...w.fotos.map((src,i)=>({src,full:src,title:'Fotografía de archivo',thumb:src})),...w.estudio.map(s=>({src:print(s),full:print(s),title:'Estudio 3D · '+({dorso:'Reverso',perfil:'Perfil',frente:'Frente',detalle:'Detalle'})[s.split('-').at(-1)],thumb:'motor/mini/'+s+'.webp'}))]
  const shot=entries[photoIndex]
  still(shot.src,shot.full,w.titulo+' · '+shot.title)
  thumbs(entries.map(s=>s.thumb),photoIndex,'Vista',j=>{photoIndex=j;selectView(w,v)})
  tip.textContent=shot.title+'. '+(entries.length>1?'Usa las flechas para cambiar de vista.':'Amplía la imagen para ver los detalles.')
  tip.setAttribute('aria-live','polite')
  all('.thumbs button').forEach((el,i)=>{el.title=entries[i].title;el.setAttribute('aria-label',el.title+' · '+(i+1))})
 }else if(v==='model'){
  tip.textContent='Arrastra para girar. Con dos dedos o con los botones puedes acercar y alejar la pieza.'
  loadView(w,v)
 }else if(v==='compare'){
  const list=w.camaras
  tip.textContent='Mueve la línea para comparar el contorno. El encuadre y la profundidad son aproximados.'
  thumbs(list.map(c=>c.src),comparison,'Vista',j=>{comparison=j;selectView(w,v)})
  loadView(w,v,list[comparison])
 }
}
function detail(w){
 active=w;const k=w.id,pos=ids.indexOf(k),fromIndex=history.state?.fromIndex,prev=ids[pos-1],next=ids[pos+1]
 const returnTo=fromIndex?back(fromIndex,'Volver al índice'):back(roomPath(cur.num),'Volver a la sala')
 const art=(k,prev)=>k?'<a class="round" href="'+itemPath(k)+'" aria-label="Obra '+(prev?'anterior':'siguiente')+'" title="'+esc(works[k].titulo)+'">'+svg(prev?'prev':'next')+'</a>':'<button aria-label="Obra '+(prev?'anterior':'siguiente')+'" class="round" disabled>'+svg(prev?'prev':'next')+'</button>'
 main.innerHTML='<article class="detail"><div class="subnav">'+returnTo+'<div class="toolrow"><span class="count">Obra '+two(pos+1)+' de '+ids.length+'</span>'+art(prev,true)+art(next,false)+'</div></div>'+
 '<div class="sheet">'+stage+'<section class="spec"><div class="rtitle"><div class="over expo">'+k.toUpperCase()+' · <a href="'+galleryPath(parent(cur,history.state?.group))+'">'+parent(cur,history.state?.group).name+'</a>'+'</div><h1>'+esc(w.titulo)+'</h1><p class="sub">'+cur.title+' · Sala '+two(w.room)+'</p></div>'+
 '<div class="tabs" role="group" aria-label="Vistas de la obra">'+tab('single','obra','En sala')+tab('model','turn','Girar en 3D')+(w.fotos.length+w.estudio.length?tab('archive','camera','Vistas ('+(w.fotos.length+w.estudio.length)+')'):'')+(w.camaras.length?tab('compare','compare','Comparar'):'')+'</div><p class="help"></p><div class="thumbs" hidden></div>'+
 '<div class="luz-obra" role="group" aria-label="Iluminación del modelo" hidden></div>'+
 '<div class="lower"><button id="info" class="plain">'+svg('info')+'Ficha y medidas</button>'+link(roomPath(w.room),'Ver sala '+two(w.room),'plain','right')+'</div></section></div></article>'
 all('.tab').forEach(t=>t.onclick=()=>selectView(w,t.dataset.view))
 $('#info').onclick=()=>info(w)
 if(interior){
  $('.subnav').hidden=true
  $('.expo a').replaceWith($('.expo a').textContent)
  $('.lower a').remove()
 }
 action=k=>{
  if(k==='Escape'&&interior){window.parent.postMessage('regresar-sala','*');return}
  if(k==='Escape'){if(mode==='single')$('.subnav .plain').click();else{$('.tab').click();$('.tab').focus({preventScroll:true})}}
  if(k==='ArrowLeft'||k==='ArrowRight'){
   const right=k==='ArrowRight'
   if((mode==='compare'||mode==='archive')&&!$('.miniControls').hidden)$(right?'#goNext':'#goPrev').click()
   else if(mode==='single'&&(right?next:prev))prepare(itemPath(right?next:prev))
  }
 }
 shut=()=>window.escultura?.pause()
 selectView(w,'single')
}
// END_DETAIL
const entered={}
function info(w){
 const k=w.id
 const how=w.air?'Mide desde la parte superior de la pieza o del gancho hasta el punto más bajo. Deja fuera el hilo que la une al techo.':w.sec===5?'Mide la altura del conjunto reproducido, desde el suelo hasta el elemento más alto, incluidos los soportes del modelo.':'Mide desde el apoyo hasta el punto más alto. Incluye la base propia de la obra y deja fuera el pedestal de sala.'
 const title=esc(w.titulo)
 openPop('Ficha de obra','<div class="over">'+k.toUpperCase()+' · '+cur.title+'</div><h3>'+title+'</h3>'+
 '<p>Enric Segarra i Garibo · '+esc(w.serie)+'</p><p>'+esc(w.nota||'Modelo tridimensional basado en las fotografías del archivo. Las caras ocultas y las uniones se han interpretado a partir de las vistas disponibles.')+'</p>'+
 (window.catalogoWeb?.[k]?link('index.html#/obra/'+window.catalogoWeb[k],'Ver la ficha en la web','plain','ahead'):'')+
 (!interior?'<p>'+link('Detalles.html#'+k,'Ver la foto junto al modelo 3D','plain','compare')+'</p>':'')+
 '<p>La escala del montaje es provisional. La altura real todavía no está documentada en esta ficha.</p>'+
 '<div class="toolrow"><a class="ghost" href="'+w.img+'" download>'+svg('download')+'Descargar imagen</a><a class="ghost" href="obras/'+k+'.glb" download>'+svg('download')+'Descargar modelo 3D</a></div>'+
 '<details><summary>Ajustar el modelo a una altura real</summary><p>'+how+'</p><label>Altura en cm <input type="text" inputmode="decimal" id="height" placeholder="cm" autocomplete="off"></label><p id="dims" role="status"></p><div class="toolrow"><button id="export" class="cta" disabled>'+svg('download')+'Guardar copia a escala</button></div><p style="margin-top:15px">La copia se guarda en formato GLB. La altura introducida solo se aplica a esa copia.</p></details>')
 if(interior)all('a[href^="index.html"]',pop).forEach(a=>a.target='_top')
 const details=$('details',pop),field=$('#height'),btn=$('#export'),dims=$('#dims')
 let raw,bounds,factor,started=false
 field.value=entered[k]||''
 field.oninput=()=>{
  const text=entered[k]=field.value.trim(),cm=Number(text.replace(',','.'))
  btn.disabled=true
  if(!bounds)return
  if(!text){dims.textContent='';return}
  if(!(cm>0&&cm<=100000)||!/^\d*([.,]\d+)?$/.test(text)){dims.textContent='Escribe una altura positiva en centímetros.';return}
  const fmt=m=>(m*factor*100).toLocaleString('es-ES',{maximumFractionDigits:1})
  factor=cm/bounds.y/100;btn.disabled=false
  dims.textContent='Ancho estimado ≈ '+fmt(bounds.x)+' cm  ·  Fondo estimado ≈ '+fmt(bounds.z)+' cm'
 }
 details.ontoggle=async()=>{
  if(!details.open||started)return
  started=true;dims.textContent='Leyendo las proporciones…'
  try{
   raw=await window.escultura.read(k)
   bounds=window.escultura.dimensions(raw,k);field.oninput()
  }catch(e){started=false;dims.textContent='No se han podido leer las dimensiones. Puedes descargar el modelo original.';console.error(e)}
 }
 btn.onclick=()=>{
  const uri=URL.createObjectURL(new Blob([window.escultura.adjust(raw,k,factor)],{type:'model/gltf-binary'}))
  const a=document.createElement('a');a.href=uri;a.download=k+'-'+field.value.trim().replace(',','.')+'cm.glb';a.click();setTimeout(()=>URL.revokeObjectURL(uri),30000)
 }
}
function guides(){
 const where=source.startsWith('#obra/')||source==='#salas'||source==='#obras'?source:roomPath(cur.num)
 const w={id:'guias',titulo:'Enric y Floki',front:0,guide:true}
 main.innerHTML='<article class="detail"><div class="subnav">'+back(where,'Volver a la visita')+'</div><div class="sheet">'+stage+
 '<section class="spec"><div class="rtitle"><div class="over expo">Los guías</div><h1>Enric y Floki</h1><p class="sub">Enric lleva las gafas al cuello y la camiseta del taller. A su lado, Floki ladea la cabeza.</p></div>'+
 '<div class="tabs guide-tabs">'+tab('shade','obra','A la sombra')+tab('walk','ahead','Caminar')+tab('model','turn','Ver en 3D')+tab('enric','camera','Enric')+tab('floki','camera','Floki')+tab('together','camera','Luz de tarde')+tab('step','camera','En el escalón')+tab('rest','camera','Bajo la morera')+tab('standing','camera','De pie')+tab('side','camera','Perfil de Floki')+tab('hello','camera','El saludo')+tab('caress','camera','La caricia')+'</div>'+
 '<p class="help"></p><div class="parts" hidden><button class="part" data-gesture="wave">Saludar</button><button class="part" data-gesture="pet">Acariciar a Floki</button><button class="part" data-gesture="present">Presentar</button><button class="part" data-gesture="listen">Llamar a Floki</button></div>'+
 '<div class="guide-text"><p class="over">'+cur.label+'</p><p>'+cur.desc+'</p></div><div class="lower">'+link(roomPath(cur.num),'Ir a «'+cur.title+'»','plain')+'</div></section></div></article>'
 $('.stage').classList.add('portrait')
 function pose(v){
  const film=$('#paseo-guia')
  if(film)film.remove()
  viewState(v)
  if(v==='walk'){
   const frame=document.createElement('iframe')
   frame.id='paseo-guia'
   frame.title='Enric y Floki caminando por el jardín'
   frame.allowFullscreen=true
   frame.style.cssText='display:block;width:100%;height:100%;border:0;position:absolute;inset:0;z-index:3;background:#f8f6f0'
   frame.src='motor/paseo.html?v=sala4#ficha'
   $('.stage').appendChild(frame)
   $('.help').innerHTML='<span style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px 16px"><a class="plain" href="motor/paseo.html?v=sala4" target="_blank" rel="noopener">Abrir el paseo en grande</a><a class="plain" href="motor/paseo.mp4" target="_blank" rel="noopener">Ver vídeo</a></span>'
  }else if(v==='model'){
   $('.help').textContent=matchMedia('(prefers-reduced-motion: reduce)').matches?'Elige un gesto para ver la pose sin animación.':'Arrastra para girar o elige un gesto.'
   loadView(w,v)
  }else{
   const k={shade:'sombra',rest:'descanso',step:'escalon',standing:'retrato',side:'floki',together:'juntos',enric:'rostro',floki:'perro',hello:'saludo',caress:'caricia'}[v]
   still(print(k),print(k),{shade:'Enric y Floki a la sombra del jardín',rest:'Enric sentado en el jardín con Floki a sus pies',step:'Enric de pie con Floki sentado en el escalón',standing:'Enric y Floki juntos de pie en el estudio',side:'Floki de perfil en el estudio',together:'Enric y Floki en primer plano',enric:'Enric Segarra',floki:'Floki',hello:'Enric saluda junto a Floki',caress:'Enric acaricia la cabeza de Floki'}[v])
   $('.help').textContent='Elige «Caminar» para acompañarlos en el paseo o «Ver en 3D» para descubrir sus gestos.'
  }
 }
 all('.tab').forEach(t=>t.onclick=()=>pose(t.dataset.view))
 all('.part').forEach(b=>b.onclick=()=>window.escultura.gesture(b.dataset.gesture))
 action=key=>{if(key==='Escape')$('.subnav .plain').click()}
 shut=()=>window.escultura?.pause();pose('shade')
}
document.addEventListener('keydown',e=>{
 if(pop.open||zview.open||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.target.matches('input,textarea,select'))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='Escape'){e.preventDefault();action(e.key)}
})
show()
})()
