/* Atrio en metros. Las superficies reciben la iluminación horneada en Blender.
   No hay que pedir ninguna de las salas interiores para caminar por aquí. */
'use strict'
window.salaEnric=async function({hero,reduccion}){

  const {motor,forma,script}=window.baseES
  const p=hero.querySelector('.pasillo'),m=p.querySelector('.mural')
  const puertas=[...m.querySelectorAll('.entrada')],inicio=hero.querySelector('.pista .centrar')
  const estrecho=matchMedia('(max-width:760px)')
  const carga=motor(),local=location.protocol==='file:'
  const [T]=await Promise.all([carga,local?script('paredes.js'):Promise.resolve(),script('formas/esc-009.js'),script('formas/mov-023.js')])
  const loader=new T.TextureLoader()
  const fondos=local?window.paredesES:['ligera/umbral.webp','ligera/fondo.webp']
  // La fotografía visible y la textura WebGL usan el mismo WebP del vestíbulo.
  const portada=m.querySelector('img.edificio')
  async function textura(url,i){
    if(!local&&i===0&&portada?.decode&&portada.src===new URL(url,document.baseURI).href){
      try{
        await portada.decode()
        const mapa=new T.Texture(portada)
        mapa.needsUpdate=true
        return mapa
      }catch{} // Si no se puede reutilizar, dejar que Three cargue la imagen.
    }
    return loader.loadAsync(url)
  }
  const [fachada,fondo,talla,cestas]=await Promise.all([...fondos.map(textura),forma(T,'esc-009'),forma(T,'mov-023')])
  if(document.querySelector('dialog[open]'))await new Promise(ok=>{
    const esperar=new MutationObserver(()=>{
      if(!document.querySelector('dialog[open]')){esperar.disconnect();ok()}
    })
    esperar.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open'],childList:true})
  })
  const render=new T.WebGLRenderer({antialias:!window.baseES.movil||devicePixelRatio<2,alpha:false,powerPreference:'low-power'})
  const lienzo=render.domElement
  lienzo.setAttribute('aria-hidden','true')
  const mundo=new T.Scene(),cam=new T.PerspectiveCamera(2*Math.atan(.914625/2)*180/Math.PI,16/9,.05,60)
  cam.projectionMatrix.elements[9]=.099555556
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  mundo.background=new T.Color('#ccc3b8')
  const limite=(n,a,b)=>Math.max(a,Math.min(n,b))
  const xs=[-6.42,-3.3,0,3.3,6.42]
  function poner(geo,material,x=0,y=0,z=0){
    const o=new T.Mesh(geo,material)
    o.position.set(x,y,z);mundo.add(o);return o
  }
  const pared=[fachada,fondo].map(map=>{
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=Math.min(4,render.capabilities.getMaxAnisotropy())
    return new T.MeshBasicMaterial({map,side:T.DoubleSide})
  })
  function proyectar(g,plano=0){
    const v=g.attributes.position
    const uv=new T.BufferAttribute(new Float32Array(v.count*2),2)
    for(let i=0;i<v.count;i++){
      const d=10-v.getZ(i)
      uv.setXY(i,.5+v.getX(i)/(1.626*d),.450222222+(v.getY(i)-1.54)/(.914625*d))
    }
    g.setAttribute('uv',uv)
    return poner(g,pared[plano])
  }
  function plano(x1,x2,y1,y2,z,pl=0){
    return proyectar(new T.PlaneGeometry(x2-x1,y2-y1).translate((x1+x2)/2,(y1+y2)/2,z),pl)
  }
  // Arcos con jambas de 47 cm y planos de fuga independientes.
  let extremo=-14
  xs.forEach((x,i)=>{
    const r=i===2?1.425:1.204,h=i===2?2.85:2.52
    plano(extremo,x-r,0,9,0)
    extremo=x+r
    const superior=[],interior=[]
    function tramo(arr,a,b,c,d){arr.push(...a,...b,...c,...a,...c,...d)}
    const puntos=[[x-r,0]]
    for(let j=0;j<=88;j++){
      const a=j/88*Math.PI
      puntos.push([x-r*Math.cos(a),h+r*Math.sin(a)])
    }
    puntos.push([x+r,0])
    for(let j=1;j<puntos.length;j++){
      const [a,b]=puntos[j-1],[u,v]=puntos[j]
      tramo(superior,[a,b,0],[u,v,0],[u,9,0],[a,9,0])
      tramo(interior,[a,b,0],[a,b,-.47],[u,v,-.47],[u,v,0])
    }
    for(const vertices of [superior,interior]){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
      proyectar(geo)
    }
  })
  plano(extremo,14,0,9,0)
  plano(-15,15,-.1,8,-2.81,1)
  proyectar(new T.PlaneGeometry(30,7,1,160).rotateX(-Math.PI/2).translate(0,0,3.5))
  proyectar(new T.PlaneGeometry(30,3,1,64).rotateX(-Math.PI/2).translate(0,0,-1.5),1)
  const sol=new T.DirectionalLight(0xffedd6,1.82)
  sol.position.set(-5,8,4)
  const reflejo=new T.DirectionalLight(0xfff3dd,.92)
  reflejo.position.set(1,3,-4)
  mundo.add(sol,reflejo,new T.HemisphereLight(0xfff9f4,0xe3c7b1,1.87))
  const marcaObjetos=mundo.children.length
  const pedestal=(w,h,y,color)=>poner(new T.BoxGeometry(w,h,w),new T.MeshStandardMaterial({color}),xs[1]*1.043,y,-.43)
  pedestal(.93,.066,.033,0x211d19)
  pedestal(1.002,.758,.431,0xe3dcd3)
  talla.position.set(xs[1]*1.043,.81,-.43);talla.scale.setScalar(1.85)
  talla.rotation.y=.166
  const mobil=new T.Group()
  mobil.position.set(xs[0]*1.043,2.888,-.43)
  cestas.scale.setScalar(2.008);cestas.position.y=-2.008
  mobil.add(cestas);mundo.add(talla,mobil)
  poner(new T.CylinderGeometry(.005,.005,1.67,6),new T.MeshBasicMaterial({color:0x373733}),mobil.position.x,3.7,-.43)
  const trazo=document.createElement('canvas')
  trazo.width=trazo.height=128
  const g=trazo.getContext('2d'),gr=g.createRadialGradient(64,64,1,64,64,64)
  gr.addColorStop(0,'rgba(23,12,4,.65)');gr.addColorStop(.36,'rgba(23,12,4,.35)');gr.addColorStop(1,'rgba(23,12,4,0)')
  g.fillStyle=gr;g.fillRect(0,0,128,128)
  const sombraMap=new T.CanvasTexture(trazo)
  function sombra(w,h,op=1){
    const s=poner(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:sombraMap,depthWrite:false,transparent:true,opacity:op}))
    s.rotation.x=-Math.PI*.5;s.position.y=.008
    return s
  }
  sombra(1.9,1.94).position.set(talla.position.x,.014,-.34)
  sombra(.93,.62).position.set(talla.position.x,.814,-.43)
  const objetosEntrada=mundo.children.slice(marcaObjetos)
  let f,equipo,turno=0
  let modo='sola',t=0,anterior=0,raf=0,inactiva=false,sucia=true,enPantalla=false,angulo=.489
  let cx=0,cz=10,metaX=0,metaZ=10,arrastre=null,ignorar=0
  let posX=-1.24,posZ=1.98
  const figuras=[],teclas=new Set()
  function avisar(){sucia=true;if(!inactiva&&!raf)raf=requestAnimationFrame(paso)}
  function ponerFigura(esPerro){
    const o=esPerro?f.createDog():f.createFather(),s=sombra(esPerro?1.36:1.43,esPerro?1.32:.92)
    const b=document.createElement('button')
    b.className='actor';b.hidden=true
    b.setAttribute('aria-label',esPerro?'Acariciar a Floki':'Saludar a Enric')
    m.append(b)
    const a={o,s,b,esPerro,activo:false,desde:t,x:0,z:0}
    b.onclick=()=>{a.desde=t;f.act(o,esPerro?'Caricia':'Saludar');avisar()}
    mundo.add(o);figuras.push(a)
  }
  function centro(){
    return ((p.scrollLeft+p.clientWidth/2)/m.clientWidth-.5)*1.626*(cz-posZ)+cx
  }
  function destinos(){
    for(const a of figuras){
      const offset=modo==='personaje'?(a.esPerro?.48:-.32):0
      a.x=posX+offset
      a.z=posZ+(a.esPerro?.13:0)
    }
    avisar()
  }
  async function elegir(valor){
    const actual=++turno
    if(valor!=='sola'&&!f){
      try{
        equipo??=window.baseES.personajes(T)
        f=await equipo
      }catch(error){
        equipo=null
        if(actual===turno)throw error
      }
      if(actual!==turno)return
    }
    modo=valor
    if(valor!=='sola'&&!figuras.length){ponerFigura(false);ponerFigura(true)}
    if(posZ>metaZ-7.58)posZ=metaZ-7.58
    if(estrecho.matches){posZ=Math.min(posZ,1.68);posX=centro()-.2}
    destinos()
    for(const a of figuras){
      const activo=valor==='personaje'||valor===(a.esPerro?'floki':'enric')
      if(activo&&!a.activo){
        a.o.position.set(a.x,0,a.z)
        a.desde=t
        f.act(a.o,a.esPerro?'Escuchar':'Saludar')
      }
      a.activo=a.o.visible=a.s.visible=activo
      a.b.hidden=!activo
    }
    avisar()
  }
  function cambiarCamara(x,z){
    if(estrecho.matches)return
    metaZ=limite(z,8.6,10)
    if(modo!=='sola'&&posZ>metaZ-7.58){posZ=metaZ-7.58;destinos()}
    metaX=limite(x,-.75,.75)
    inicio.hidden=Math.abs(metaX)<.01&&metaZ>9.99
    avisar()
  }
  inicio.onclick=()=>cambiarCamara(0,10)
  // El mural se desplaza en CSS. Limitar los píxeles de la cámara al arco
  // visible y una franja de seguridad sin cambiar la proyección de las puertas.
  const proyeccion=cam.projectionMatrix.clone()
  let anchoMural=0,anchoVista=0,desplazamiento=-1
  function ventana(){
    const x=Math.round(Math.max(0,Math.min(anchoMural-anchoVista,p.scrollLeft-(anchoVista-p.clientWidth)*.5)))
    if(x===desplazamiento)return
    desplazamiento=x
    lienzo.style.left=x+'px'
    const matriz=cam.projectionMatrix.copy(proyeccion).elements
    matriz[0]*=anchoMural/anchoVista
    matriz[8]=(2*x+anchoVista-anchoMural)/anchoVista
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  function encuadrar(){
    anchoMural=Math.max(1,m.clientWidth)
    anchoVista=estrecho.matches?Math.min(anchoMural,p.clientWidth+112):anchoMural
    const alto=Math.max(1,m.clientHeight)
    const ratio=Math.min(Math.max(1.35,devicePixelRatio),estrecho.matches?2.25:1.65,Math.sqrt((estrecho.matches?1740000:2350000)/(anchoVista*alto)))
    lienzo.style.width=anchoVista+'px'
    render.setSize(Math.round(anchoVista*ratio),Math.round(alto*ratio),false)
    desplazamiento=-1;ventana()
    if(estrecho.matches){
      cx=metaX=0;cz=metaZ=10;inicio.hidden=true
      posZ=Math.min(posZ,1.68);posX=centro()-.2
    }else if(Math.abs(posX)>4.8){posX=-1.24}
    destinos()
  }
  // El paseo nace detrás del arco central. Los otros cuatro umbrales dejan
  // entrever la sala real con una textura, sin cargar los mundos interiores.
  let intro=null,preparando=null
  const vistas=[],tramos=[0,1,3,4],ruta=['moviles','formas-organicas','pintura','dibujo']
  const efectos=[[],[],[],[],[]]
  for(const grupo of objetosEntrada){
    const i=grupo===mobil||grupo.position.x< -5?0:1
    grupo.traverse(o=>{if(o.isMesh)efectos[i].push([o,o.material.opacity,o.material.transparent,o.material.depthWrite,o.renderOrder])})
  }
  async function montarVistas(){
    if(local)await script('vistas.js')
    await Promise.all(tramos.map(async(i,j)=>{
      const map=await loader.loadAsync(local?window.vistasES[j]:'ligera/portadas/'+ruta[j]+'.webp')
      map.colorSpace=T.SRGBColorSpace
      const alto=3.92,ancho=2.78,fraccion=Math.min(1,ancho/alto*map.image.height/map.image.width)
      map.repeat.set(fraccion,1)
      map.offset.x=limite([.265,.7,.64,.65][j]-.5*fraccion,0,1-fraccion)
      const material=new T.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,toneMapped:false})
      const o=poner(new T.PlaneGeometry(ancho,alto),material,xs[i]*1.029,alto/2,-.48)
      o.visible=false
      vistas[i]=o
    }))
  }
  function fundir(i,opacidad){
    const o=vistas[i]
    if(!o)return
    o.visible=opacidad>.002
    o.material.opacity=opacidad
    for(const [mesh,alpha,trans,depth,orden] of efectos[i]){
      const mat=mesh.material
      if(o.visible&&!mat.transparent){mat.transparent=true;mat.needsUpdate=true}
      mat.opacity=alpha*(1-opacidad)
      mat.depthWrite=o.visible?false:depth
      mesh.renderOrder=o.visible?3:orden
      mesh.visible=opacidad<.998
      if(!o.visible&&mat.transparent!==trans){mat.transparent=trans;mat.needsUpdate=true}
    }
  }
  const suave=x=>{x=limite(x,0,1);return x*x*(3-2*x)}
  // En pantalla estrecha se mira por un solo arco. El nombre y el destino
  // de su botón siguen a la vista de la sala que se ve detrás de los guías.
  const central=puertas[2],pestanas=[...hero.querySelectorAll('[data-puerta]')]
  function vistaCentral(i){
    if(intro.indice===i)return
    intro.indice=i
    const etiqueta=pestanas[i].textContent
    central.querySelector('span').firstChild.nodeValue=etiqueta
    central.setAttribute('aria-label','Entrar en '+etiqueta+' en 3D')
    if(i===2)delete central.dataset.vista
    else central.dataset.vista=pestanas[i].dataset.sala
    pestanas.forEach((b,j)=>b.setAttribute('aria-current',String(i===j)))
  }
  function presentarMovil(s){
    let activa=2
    for(const [i,t0] of [[0,.25],[1,1.98],[3,3.71],[4,5.44]]){
      const o=vistas[i]
      if(!o)continue
      const u=s-t0
      const opacidad=suave(u/.46)*(1-suave((u-1.42)/.55))
      o.visible=opacidad>.002
      o.material.opacity=opacidad
      o.position.set(0,2.26,-.48)
      o.scale.setScalar(1.16)
      if(opacidad>.5)activa=i
    }
    vistaCentral(activa)
  }
  function terminarIntro(){
    if(!intro)return
    if(intro.movil){
      vistaCentral(2)
      for(const i of tramos)if(vistas[i]){
        vistas[i].position.set(xs[i]*1.029,1.96,-.48)
        vistas[i].scale.setScalar(1)
      }
    }
    intro=null
    metaZ=10;metaX=0
    for(const i of tramos)fundir(i,0)
    puertas.forEach(b=>b.classList.remove('invitada'))
    for(const a of figuras){
      a.o.position.set(a.x,0,a.z)
      a.desde=t-3.3;f.act(a.o,'Reposo')
      a.o.rotation.y=Math.atan2(cx-a.x,cz-a.z)+(a.esPerro?-.24:.12)
    }
    avisar()
  }
  function bienvenida(invitar,fin){
    if(estrecho.matches)p.scrollTo({left:puertas[2].offsetLeft-p.clientWidth/2,behavior:'instant'})
    if(!preparando)preparando=montarVistas().catch(()=>{})
    intro={inicio:null,invitar,fin,movil:estrecho.matches,indice:2}
    cx=metaX=0;cz=metaZ=10;inicio.hidden=true
    posX=estrecho.matches?-.16:-1.24;posZ=estrecho.matches?1.58:1.98
    destinos()
    for(const a of figuras){
      a.o.position.set(a.esPerro?.45:-.45,0,a.esPerro?-1.35:-.88)
      a.o.rotation.y=Math.atan2(a.x-a.o.position.x,a.z-a.o.position.z)
      a.desde=t
      f.act(a.o,'Reposo')
    }
    avisar()
  }
  function secuencia(ahora){
    if(intro.inicio==null)intro.inicio=ahora
    const s=(ahora-intro.inicio)/1000
    const viaje=suave(s/2.6)*(1-suave((s-3.6)/4.3))
    if(!estrecho.matches){
      metaZ=10-.52*viaje
      metaX=viaje*(-.28+.5*suave((s-1.6)/2.38))
    }
    const inicios=[.25,1.55,3.05,4.35,5.85]
    for(const [i,puerta] of puertas.entries()){
      const local=s-inicios[i]
      puerta.classList.toggle('invitada',!estrecho.matches&&local>0&&local<.9)
      if(i!==2&&!estrecho.matches)fundir(i,suave(local/.5)*(1-suave((local-1.1)/.67)))
    }
    if(intro.movil)presentarMovil(s)
    if(!intro.saludo&&s>=1.97){
      intro.saludo=true
      for(const a of figuras){a.desde=t;f.act(a.o,a.esPerro?'Escuchar':'Saludar')}
    }
    if(!intro.elegir&&s>=4.8){
      intro.elegir=true
      intro.invitar()
      for(const a of figuras){a.desde=t;f.act(a.o,a.esPerro?'Caricia':'Presentar')}
    }
    if(s>=8){
      const fin=intro.fin
      terminarIntro();fin()
    }
  }
  function animar(a,dt){
    if(!a.activo)return
    const {o,s,b,esPerro}=a
    const dx=a.x-o.position.x,dz=a.z-o.position.z,d=Math.hypot(dx,dz)
    const andar=d>.016&&(!reduccion.matches||!!intro)
    const avance=andar?Math.min(1,dt*(esPerro?2.15:1.62)/d):1
    o.position.x+=dx*avance;o.position.z+=dz*avance
    const ang=andar?Math.atan2(dx,dz):Math.atan2(cx-o.position.x,cz-o.position.z)+(esPerro?(intro?.saludo&&!intro.elegir?-.95:-.24):intro?.elegir?-.21:.12)
    const dif=ang-o.rotation.y
    o.rotation.y+=Math.atan2(Math.sin(dif),Math.cos(dif))*(reduccion.matches?1:1-Math.exp(-dt*12))
    s.position.x=o.position.x;s.position.z=o.position.z
    const edad=(t-a.desde)*(intro?.saludo&&!intro.elegir?3.2/2.83:1)
    if(edad>3.2&&a.reposo!==a.desde){a.reposo=a.desde;f.act(o,'Reposo')}
    f.updateCharacter(o,reduccion.matches&&!intro?0:andar?t:edad%6,dt,andar,!reduccion.matches||!!intro)
    const l=cz-o.position.z
    b.style.left=(50+100*(o.position.x-cx)/(1.626*l))+'%'
    b.style.top=(54.97778+154/(.914625*l))+'%'
    b.style.width=(100*(esPerro?.65:.56)/(1.626*l))+'%'
    b.style.height=(100*(esPerro?.78:1.77)/(.914625*l))+'%'
  }
  function paso(ahora){
    raf=0
    if(inactiva)return
    const gente=modo!=='sola'
    if(!sucia&&(ahora-anterior<(intro||gente||arrastre||teclas.size?14:31))){raf=requestAnimationFrame(paso);return}
    const dt=Math.min(intro?.24:.09,(ahora-anterior)/1000);anterior=ahora;t+=dt
    if(intro)secuencia(ahora)
    if(teclas.size){
      const eje=(a,b)=>Number(teclas.has(a))-Number(teclas.has(b))
      const dx=eje('d','a')*dt,dz=eje('s','w')*dt
      if(gente){
        posX=limite(posX+dx*1.52,-5.7,5.7);posZ=limite(posZ+dz*1.52,.62,estrecho.matches?1.87:Math.min(2.42,cz-7.58));destinos()
      }else cambiarCamara(metaX+dx,metaZ+dz)
    }
    const suavidad=reduccion.matches?1:1-Math.exp(-dt*8)
    cx+=(metaX-cx)*suavidad;cz+=(metaZ-cz)*suavidad
    const movimiento=Math.abs(metaX-cx)+Math.abs(metaZ-cz)>.0005
    cam.position.set(cx,1.54,cz)
    if(!intro&&(sucia||movimiento))puertas.forEach((b,i)=>{
      const x=50+(xs[i]-cx)*100/(1.626*cz)
      b.style.setProperty('--x',limite(x,7,93)+'%')
      b.style.width=limite(2*Math.min(x,100-x),12,i===2?18:17)+'%'
    })
    mobil.rotation.y=angulo+(reduccion.matches?0:.32*Math.sin(t*.61))
    mobil.rotation.z=reduccion.matches?0:.014*Math.sin(t*1.66)
    if(estrecho.matches)ventana()
    figuras.forEach(a=>animar(a,dt))
    render.render(mundo,cam)
    if(!enPantalla){
      enPantalla=true;p.classList.add('viva');lienzo.classList.add('activa')
    }
    sucia=false
    if(!raf&&(intro||!reduccion.matches||movimiento||teclas.size))raf=requestAnimationFrame(paso)
  }
  function pausar(valor){
    inactiva=valor
    if(valor){
      teclas.clear();cancelAnimationFrame(raf);raf=0
      if(estrecho.matches&&enPantalla){render.setSize(1,1,false);lienzo.classList.remove('activa');enPantalla=false}
    }else if(estrecho.matches&&!enPantalla){encuadrar();anterior=performance.now();avisar()}
    else avisar()
  }
  function suelo(e){
    if(intro)hero.dispatchEvent(new Event('interaccion'))
    const r=m.getBoundingClientRect()
    const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height
    if(v<.687||v>.945)return
    if(modo==='sola'){
      const d=limite((.93-v)*6.8,.05,1.52)
      cambiarCamara((u-.5)*1.9,10-d)
    }else{
      posZ=limite(cz-1.54/(.914625*(v-.5497778)),.58,estrecho.matches?1.87:Math.min(2.42,cz-7.58))
      const limiteX=.715*(cz-posZ)
      posX=limite((u-.5)*1.626*(cz-posZ)+cx,cx-limiteX,cx+limiteX)
      destinos()
    }
  }
  p.addEventListener('pointerdown',e=>{
    if(intro&&estrecho.matches&&!e.target.closest('[data-vista]'))hero.dispatchEvent(new Event('interaccion'))
    if(e.button!==0||!e.isPrimary||estrecho.matches)return
    ignorar=0
    arrastre={x:e.clientX,y:e.clientY,cx:metaX,cz:metaZ,activo:false}
  })
  window.addEventListener('pointermove',e=>{
    if(!arrastre||!e.isPrimary)return
    const dx=e.clientX-arrastre.x,dy=e.clientY-arrastre.y
    if(Math.hypot(dx,dy)<6&&!arrastre.activo)return
    if(intro)hero.dispatchEvent(new Event('interaccion'))
    arrastre.activo=true
    p.classList.add('arrastre')
    cambiarCamara(arrastre.cx-4*dx/p.clientWidth,arrastre.cz+4*dy/p.clientHeight)
  })
  function terminar(){
    if(arrastre?.activo)ignorar=performance.now()+240
    arrastre=null;p.classList.remove('arrastre')
  }
  window.addEventListener('pointerup',terminar);window.addEventListener('pointercancel',terminar)
  p.addEventListener('click',e=>{
    if(e.detail&&performance.now()<ignorar){e.stopImmediatePropagation();e.preventDefault();return}
    if(!e.target.closest('button'))suelo(e)
  },true)
  estrecho.addEventListener('change',()=>{if(intro)hero.dispatchEvent(new Event('interaccion'))})
  p.addEventListener('scroll',()=>{
    if(estrecho.matches){ventana();avisar()}
    if(intro?.movil&&Math.abs(p.scrollLeft+p.clientWidth/2-central.offsetLeft)>4)hero.dispatchEvent(new Event('interaccion'))
    if(estrecho.matches&&modo!=='sola'){posX=centro()-.2;destinos()}
  },{passive:true})
  window.addEventListener('keydown',e=>{
    if(inactiva||e.ctrlKey||e.altKey||e.metaKey||window.scrollY>hero.clientHeight*.5||document.querySelector('dialog[open]'))return
    const k=e.key.toLowerCase()
    if(k==='escape')cambiarCamara(0,10)
    if(['w','a','s','d'].includes(k)){teclas.add(k);avisar()}
  })
  window.addEventListener('keyup',e=>teclas.delete(e.key.toLowerCase()))
  window.addEventListener('blur',()=>{terminar();teclas.clear()})
  reduccion.addEventListener('change',avisar)
  lienzo.addEventListener('webglcontextlost',()=>lienzo.classList.remove('activa'))
  lienzo.addEventListener('webglcontextrestored',()=>{enPantalla=false;avisar()})
  m.prepend(lienzo)
  new ResizeObserver(encuadrar).observe(m)
  encuadrar()
  return {elegir,pausar,bienvenida,terminarIntro}
}
