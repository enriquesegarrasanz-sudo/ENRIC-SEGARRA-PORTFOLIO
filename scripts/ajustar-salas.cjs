/* Actualiza el visor web desde el paquete comprimido del museo sin alterar la copia de taller. */
const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')
const entrada = path.resolve(process.argv[2] || '../Museo-Enric-3D', 'entradas/ligera/salas.js')
const paquete = fs.readFileSync(entrada, 'utf8')
const datos = paquete.match(/descomprimir\('([^']+)'/)[1]
let fuente = zlib.gunzipSync(Buffer.from(datos, 'base64')).toString('utf8')
function cambiar(desde, hasta){
  if (fuente.split(desde).length !== 2) throw Error('Revisar el visor en ' + desde)
  fuente = fuente.replace(desde, () => hasta)
}

// En el jardín las copas comparten mallas. Despejar solo los fragmentos
// entre cámara y guía conserva el resto del árbol, su sombra y la brisa.
function despejarVegetacion(w, materiales){
  const paso = w.lineaDeVista = {value:new THREE.Vector4(0,0,0,0)}
  for(const mat of materiales){
    const previo = mat.onBeforeCompile, clave = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => clave+'-paso-guia'
    mat.onBeforeCompile = function(shader,renderer){
      previo.call(this,shader,renderer)
      shader.uniforms.guiaVisible = paso
      shader.vertexShader = 'varying vec3 plantaES;\n' + shader.vertexShader.replace(
        '#include <project_vertex>', '#include <project_vertex>\nplantaES=(modelMatrix*vec4(transformed,1.)).xyz;')
      shader.fragmentShader = 'uniform vec4 guiaVisible;\nvarying vec3 plantaES;\n' + shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>', [
          '#include <clipping_planes_fragment>',
          'if(guiaVisible.w>0.){',
          ' vec2 viaES=guiaVisible.xz-cameraPosition.xz;',
          ' vec2 plantaCam=plantaES.xz-cameraPosition.xz;',
          ' float tramo=dot(viaES,plantaCam)/max(dot(viaES,viaES),.001);',
          ' if(tramo>-.08&&tramo<1.04){',
          '   float alturaES=mix(cameraPosition.y,guiaVisible.y,tramo);',
          '   float radioES=mix(.85,guiaVisible.w,clamp(tramo,0.,1.));',
          '   float bordeES=max(length(plantaCam-tramo*viaES)/radioES,abs(plantaES.y-alturaES)/1.44);',
          '   if(bordeES<1.)discard;',
          '   if(bordeES<1.22 && fract(dot(floor(gl_FragCoord.xy),vec2(.75488,.56984)))>smoothstep(1.,1.22,bordeES))discard;',
          ' }',
          '}'
        ].join('\n'))
    }
  }
}
cambiar('function fronda(map,brisa,exterior){',despejarVegetacion.toString()+'\nfunction fronda(map,brisa,exterior){')
cambiar('const hojas=[mats.hoja,mats.encina,mats.monte]', [
  'const hojas=[mats.hoja,mats.encina,mats.monte]',
  ' despejarVegetacion(w,[corte,esparto,...hojas])'
].join('\n'))
cambiar('if(!detalleES.dibujar(ahora))renderer.render(world.scene,camera)', [
  'if(world.lineaDeVista){',
  '    const linea=world.lineaDeVista.value,p=state.player',
  '    if(p&&isPlayerMode()&&!selected&&!cinematicActive&&!guideStageActive){',
  "      linea.set(p.x,p.y+(visitMode==='floki'?.55:.98),p.z,visitMode==='avatar'?1.48:1.04)",
  '    }else linea.w=0',
  '  }',
  '  if(!detalleES.dibujar(ahora))renderer.render(world.scene,camera)'
].join('\n'))

// El paseo en primera persona no necesita ni las mallas ni los esqueletos.
async function cargarGuiasES(){
 if(figuras)return true
 try{
  cargaGuiasES??=(async()=>{
   figuras=await window.baseES.personajes(THREE)
   const sala=world
   if(!sala||sala.disposed)return
   prepararCompaniaES()
   if(sala.prepararVista){
    for(const actor of sala.companions.chars)renderer.compile(actor,camera,sala.scene)
    await esperarProgramasES(sala)
   }
  })()
  await cargaGuiasES
  return true
 }catch(error){
  cargaGuiasES=null
  console.warn('Guías no disponibles',error)
  announce('No se han podido cargar los personajes. Puedes visitar la sala en modo espectador.')
  return false
 }
}
async function conGuiasES(accion){
 const turno=++solicitudGuiasES,sala=world
 announce('Preparando los personajes…')
 if(await cargarGuiasES()&&turno===solicitudGuiasES&&sala===world)accion()
}


cambiar('const figuras=await window.baseES.personajes(THREE);','let figuras;')
cambiar('const {createFather,createDog}=figuras;','')
cambiar('guiaDeSala(createFather),dog=guiaDeSala(createDog)','guiaDeSala(figuras.createFather),dog=guiaDeSala(figuras.createDog)')
cambiar('function prepararCompaniaES(){',[
 'let cargaGuiasES,solicitudGuiasES=0',cargarGuiasES.toString(),conGuiasES.toString(),
 'function prepararCompaniaES(){return crearCompaniaES(world)}',
 'function crearCompaniaES(world){',' if(!figuras)return'
].join('\n'))
cambiar('function setVisitMode(mode){',[
 'function setVisitMode(mode){',
 ' solicitudGuiasES++',
 " if(mode!=='mute'&&!figuras)return conGuiasES(()=>setVisitMode(mode))"
].join('\n'))
cambiar('function openGuideStage(initialMode=null){','function openGuideStage(initialMode=null){\n if(!figuras)return conGuiasES(()=>openGuideStage(initialMode))')
cambiar('function previewGuideStageMode(mode,instant=false){','function previewGuideStageMode(mode,instant=false){\n if(!figuras)return')
for(const actor of ['father','dog']){
 const accion='prepararCompaniaES();inspect(world.companions.'+actor+'.userData.work)'
 cambiar("$('meet-"+actor+"').onclick=()=>{"+accion+'}',"$('meet-"+actor+"').onclick=()=>conGuiasES(()=>{"+accion+'})')
}
// La presentación reutiliza la cámara y la luz de la sala ya cargada.
// Se dibuja con otra cámara para conservar la posición y los controles del paseo.
function bienvenidaEnSala(){
 const panel=$('elegir-visita'),ayuda=panel.querySelector('.ayuda-visita')
 const duracion=8000
 let vista,inicio,turno=0
 function mostrar(){
  if(!entered)enter()
  const titulos={gallery:'Galería Blanca',organic:'Formas orgánicas',curvos:'Planos curvos',mobiles:'Móviles',drawings:'Dibujo',paintings:'Pintura',garden:'Jardín'}
  panel.querySelector('.sala-actual').textContent=(titulos[world.id]||'Exposición')+' · Visita 3D'
  document.body.classList.add('presentando-sala')
  panel.style.setProperty('--duracion-entrada',duracion+'ms')
  panel.showModal()
  inicio=null
  vista=camera.clone(false)
 }
 async function elegir(modo){
  const actual=++turno
  if(modo!=='mute'&&!figuras){
   const boton=panel.querySelector('[data-recorrido="avatar"]')
   boton.disabled=true
   panel.setAttribute('aria-busy','true')
   ayuda.textContent='Preparando a Enric y Floki…'
   const listo=await cargarGuiasES()
   if(actual!==turno||!panel.open)return
   boton.disabled=false
   panel.removeAttribute('aria-busy')
   if(!listo){
    ayuda.textContent='No se han podido cargar. Reintenta o entra como espectador.'
    return
   }
  }
  panel.close()
  document.body.classList.remove('presentando-sala')
  commitGuideStageMode(modo)
  enter()
 }
 panel.addEventListener('click',e=>{
  const boton=e.target.closest('[data-recorrido]')
  if(boton)elegir(boton.dataset.recorrido)
 })
 panel.addEventListener('cancel',e=>{e.preventDefault();elegir('mute')})
 panel.addEventListener('close',()=>{document.body.classList.remove('presentando-sala');vista=null})
 function camara(ahora){
  if(!panel.open||!vista)return camera
  if(inicio===null){inicio=ahora;panel.classList.add('en-escena')}
  const t=reduced.matches?1:Math.min(1,(ahora-inicio)/duracion)
  if(t===1)return camera
  // Travelling lateral con un giro suave que termina en la vista real.
  const curva=t*t*(3-2*t),avance=1-curva
  vista.copy(camera,false)
  vista.translateX(.72*avance-.36*Math.sin(Math.PI*curva))
  vista.rotateY(.17*avance-.09*Math.sin(Math.PI*curva))
  vista.rotateX(.055*Math.sin(Math.PI*curva))
  vista.fov=Math.min(94,camera.fov+11*avance)
  vista.updateProjectionMatrix()
  return vista
 }
 return {mostrar,camara,activa:()=>panel.open,animando:t=>panel.open&&!reduced.matches&&(inicio===null||t-inicio<duracion)}
}
cambiar('async function init(){',bienvenidaEnSala.toString()+'\nconst entradaES=bienvenidaEnSala()\nasync function init(){')
cambiar('const paused=hasDialog();if(paused&&fondoEnPausa(dt))','const paused=hasDialog()&&!entradaES.activa();if(paused&&fondoEnPausa(dt))')
cambiar('if(!detalleES.dibujar(ahora))renderer.render(world.scene,camera)', 'if(!detalleES.dibujar(ahora))renderer.render(world.scene,entradaES.camara(ahora))')
cambiar("const requestedMode=params.get('visita')||params.get('visit')||'acompanada';",[
 "const modoURL=params.get('visita')||params.get('visit');",
 "  const elegirAlEntrar=!guardada&&!obraParam&&!animParam&&!serieParam&&",
 "    !['gestion','modelos','fauna','ventana','nivel','rincon'].some(k=>params.has(k))&&",
 "    (params.has('elegir')||(!params.has('pruebas')&&!modoURL));",
 "  let requestedMode=elegirAlEntrar?'mute':(modoURL||'acompanada');",
 "  if(!['mute','sola'].includes(requestedMode)&&!await cargarGuiasES())requestedMode='mute';"
].join('\n'))
cambiar('finalizarEntrada(params);requestAnimationFrame(animate);',[
 'finalizarEntrada(params);',
 '  if(elegirAlEntrar&&!selected&&!hasDialog())entradaES.mostrar();',
 '  requestAnimationFrame(animate);'
].join('\n'))
// Una interrupción transitoria de WebGL no debe inhabilitar la sala restaurada.
const interrupcion=fuente.split('\n').find(linea=>linea.includes("canvas.addEventListener('webglcontextlost'"))
cambiar(interrupcion,[
 " let esperaContexto",
 " canvas.addEventListener('webglcontextlost',e=>{",
 "  e.preventDefault();stopTour();state.sinContexto=true;state.keys.clear()",
 "  clearTimeout(esperaContexto)",
 "  esperaContexto=setTimeout(()=>{",
 "   if(!state.sinContexto)return",
 "   if($('elegir-visita').open)$('elegir-visita').close()",
 "   $('fallback').hidden=false",
 "   window.parent.postMessage({type:'sin-webgl'},'*')",
 "  },2500)",
 " })",
 " canvas.addEventListener('webglcontextrestored',()=>{",
 "  clearTimeout(esperaContexto);state.sinContexto=false;state.lastFrame=0",
 "  $('fallback').hidden=true;renderer.shadowMap.needsUpdate=true",
 "  if(world)world.dirty=true",
 " })"
].join('\n'))
cambiar('state.frame=requestAnimationFrame(animate);if(document.hidden||externalPaused','state.frame=requestAnimationFrame(animate);if(state.sinContexto||document.hidden||externalPaused')

// Evitar que la sombra de la pose anterior aparezca sobre la camiseta en movimiento.
cambiar('const renovar=ahora-c.ultimaSombra>=periodo', 'const renovar=(isPlayerMode()&&state.walkBlend>.01)||ahora-c.ultimaSombra>=periodo')

// Terminar los trabajos costosos del jardín durante la llegada. El fondo
// puede tardar en una conexión lenta y no debe bloquear el acceso a la sala.
cambiar("const g=cv.getContext('2d',{alpha:false}),azul=tipo===2", "const g=cv.getContext('2d',{alpha:false,willReadFrequently:true}),azul=tipo===2")
cambiar('for(let i=0;i<21300;i++){','const escamas=window.baseES.movil?2200:21300\n for(let i=0;i<escamas;i++){')
const detalleJardin=fuente.slice(fuente.indexOf(' w.ampliarES=()=>{'),fuente.indexOf(' if(w.poblarES){'))
if(!detalleJardin.includes("ampliarES('ribera'"))throw Error('Revisar el detalle natural')
cambiar(detalleJardin,detalleJardin.trimEnd().replace('()=>{','()=>Promise.all([').replaceAll('\n   ampliarES(',',\n   ampliarES(').replace('[,','[').replace(/\}\s*$/,'])\n'))
const poblar=fuente.slice(fuente.indexOf('   const poblar=()=>{'),fuente.indexOf('setTimeout(poblar,2250)')+'setTimeout(poblar,2250)'.length)
if(!poblar.includes('w.poblarES.shift()()'))throw Error('Revisar la fauna')
cambiar(poblar,[
 '   w.iniciarFauna=async()=>{',
 '     while(w.poblarES.length&&!w.disposed){',
 '       await new Promise(resolve=>requestAnimationFrame(resolve))',
 '       if(w.disposed)return',
 '       await w.poblarES.shift()()',
 '     }',
 '   }'
].join('\n'))
// Esperar por programa, no por el último material de cada malla. La misma
// pieza puede tener variantes para la pantalla y el fondo de la puerta.
async function esperarProgramasES(w){
 const gl=renderer.getContext()
 const cola=new Set(renderer.info.programs||[])
 const limite=performance.now()+4000
 gl.flush()
 while(cola.size&&!w.disposed&&!gl.isContextLost()&&performance.now()<limite){
  const hasta=performance.now()+(w===world?5:2)
  for(const p of cola){
   if(!p.program||!p.isReady){cola.delete(p);continue}
   if(!p.isReady())continue
   p.getUniforms?.()
   p.getAttributes?.()
   cola.delete(p)
   if(performance.now()>hasta)break
  }
  if(cola.size)await new Promise(r=>requestAnimationFrame(r))
 }
}
// Dar margen al paseo entre las transferencias grandes a la tarjeta gráfica.
async function subirTexturasES(w,imagenes){
 if(!renderer.initTexture)return
 const gl=renderer.getContext()
 let hasta=performance.now()+3,n=0
 for(const imagen of imagenes){
  if(w.disposed||gl.isContextLost())return
  if(!imagen?.isTexture||!imagen.image)continue
  renderer.initTexture(imagen)
  if(++n>=(w===world?2:1)||performance.now()>=hasta){
   await new Promise(r=>requestAnimationFrame(r))
   hasta=performance.now()+3
   n=0
  }
 }
}
// El mapa de sombras usa profundidad lineal, sin niebla. Basta un ejemplo
// por tipo de geometría, silueta y cara visible para preparar su programa.
function anticiparSombrasES(w,cam){
 if(!renderer.shadowMap.enabled||w.sombrasES)return
 const grupo=new THREE.Group(),claves=new Set()
 const caras=[THREE.BackSide,THREE.FrontSide,THREE.DoubleSide]
 w.sombrasES=[]
 w.scene.traverse(o=>{
  if(!o.isMesh||!o.castShadow||o.isInstancedMesh||!o.material||Array.isArray(o.material))return
  const m=o.material,side=m.shadowSide??caras[m.side]
  const alphaTest=m.alphaToCoverage?.5:m.alphaTest
  const clave=[!!o.isSkinnedMesh,!!m.map,side,!!alphaTest,!!o.geometry.morphAttributes.position].join('-')
  if(claves.has(clave))return
  claves.add(clave)
  const mat=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side,map:m.map||null,alphaTest})
  w.sombrasES.push(mat)
  grupo.add(o.isSkinnedMesh?new THREE.SkinnedMesh(o.geometry,mat):new THREE.Mesh(o.geometry,mat))
 })
 const niebla=w.scene.fog
 try{w.scene.fog=null;renderer.compile(grupo,cam,w.scene)}
 finally{w.scene.fog=niebla}
}
// Mientras aún se ve el interior, repartir las variantes de los materiales
// entre fotogramas. No cambiar de padre las mallas ni dejar activo el destino
// de la puerta cuando el bucle principal vaya a dibujar la sala.
async function compilarJardinES(w,cam,destino=null){
 const objetos=[]
 w.scene.traverse(o=>{
  if(o.material&&(o.isMesh||o.isLine||o.isPoints||o.isSprite))objetos.push(o)
 })
 const lote=new THREE.Group(),gl=renderer.getContext()
 let i=0
 while(i<objetos.length&&!w.disposed&&!gl.isContextLost()){
  const anterior=renderer.getRenderTarget()
  const hasta=performance.now()+2
  const programas=renderer.info.programs.length
  try{
   if(destino)renderer.setRenderTarget(destino)
   do{
    lote.children=objetos.slice(i,i+6);i+=6
    renderer.compile(lote,cam,w.scene)
   }while(i<objetos.length&&performance.now()<hasta&&renderer.info.programs.length<programas+2)
  }finally{
   if(destino)renderer.setRenderTarget(anterior)
  }
  if(i<objetos.length)await new Promise(r=>requestAnimationFrame(r))
 }
}
// Algunos controladores terminan de preparar el material al dibujarlo por
// primera vez. Dibujar un píxel por lote, justo antes de que la sala actual
// cubra el lienzo. Conservar las luces, la jerarquía y las capas originales.
async function anticiparDibujoES(w,cam,destino){
 const objetos=[],recorte=new THREE.Vector4()
 w.scene.traverseVisible(o=>{
  if(o.material)objetos.push([o,o.layers.mask])
 })
 const gl=renderer.getContext()
 for(const fondo of [destino,null]){
  for(let i=0;i<objetos.length;i+=40){
   if(w.disposed||w===world||gl.isContextLost())return
   let listo=false
   const dibujar=()=>{
    if(listo||w.disposed||w===world||gl.isContextLost())return
    const previo=renderer.getRenderTarget(),recortar=renderer.getScissorTest()
    const sombras=renderer.shadowMap,{autoUpdate,needsUpdate}=sombras
    renderer.getScissor(recorte)
    try{
     if(fondo)renderer.setRenderTarget(fondo)
     else{renderer.setScissor(0,0,1,1);renderer.setScissorTest(true)}
     sombras.autoUpdate=sombras.needsUpdate=false
     for(let j=0;j<objetos.length;j++)if(j<i||j>=i+40)objetos[j][0].layers.mask=0
     renderer.render(w.scene,cam)
     listo=true
    }finally{
     for(const [o,mascara] of objetos)o.layers.mask=mascara
     sombras.autoUpdate=autoUpdate;sombras.needsUpdate=needsUpdate
     if(fondo)renderer.setRenderTarget(previo)
     else{renderer.setScissor(recorte);renderer.setScissorTest(recortar)}
    }
   }
   cadencia.anticiparES=dibujar
   await new Promise(r=>requestAnimationFrame(r))
   if(cadencia.anticiparES===dibujar)cadencia.anticiparES=null
   if(!listo)return
  }
 }
}
async function prepararJardin(w,cam){
 if(w.id!=='garden'||w.jardinListo)return
 if(w.calentando)return w.calentando
 w.preparandoDibujo=true
 w.calentando=Promise.resolve().then(async()=>{
   try{
    if(w.disposed)return
    prepararEntornoES(w)
    if(visitMode!=="mute")crearCompaniaES(w)
    const fondo=w.ampliarES?.()
    w.ampliarES=null
    api.elegirDistancia(w,cam,innerHeight,null)
    const puerta=w.salidas?.find(p=>p.exterior)
    if(puerta?.fondo){
     const fondoPuerta=new THREE.Mesh(puerta.fondo.geometry,marcoJardinES().mat)
     renderer.compile(fondoPuerta,cam,w.scene)
     if(w!==world&&world)renderer.compile(fondoPuerta,cam,world.scene)
    }
    if(w===world)renderer.compile(w.scene,cam)
    await Promise.all([
     w.iniciarFauna?.(),
     subirTexturasES(w,w.naturaleza?.imagenes||[]),
     Promise.race([fondo,new Promise(r=>setTimeout(r,2200))])
    ])
    if(w.disposed)return
    const pieles=new Set()
    w.scene.traverse(o=>{if(o.isSkinnedMesh&&o.userData.critter)pieles.add(o.material.map)})
    const subidas=subirTexturasES(w,pieles)
    // El fondo de la puerta usa un destino lineal y la visita directa
    // usa la pantalla. Compilar las dos variantes antes de abrir las hojas.
    if(w===world)renderer.compile(w.scene,cam)
    else await compilarJardinES(w,cam)
    if(w.disposed)return
    if(w!==world||renderer.shadowMap.enabled){
     const destino=new THREE.WebGLRenderTarget(1,1)
     try{
      if(w!==world)await compilarJardinES(w,cam,destino)
      if(w.disposed)return
      const previo=renderer.getRenderTarget()
      try{
       renderer.setRenderTarget(destino)
       anticiparSombrasES(w,cam)
      }finally{renderer.setRenderTarget(previo)}
      await Promise.all([subidas,esperarProgramasES(w)])
      if(w!==world)await anticiparDibujoES(w,cam,destino)
     }finally{
      destino.dispose()
     }
    }else await Promise.all([subidas,esperarProgramasES(w)])
    if(!w.disposed)w.jardinListo=true
   }catch(error){console.warn('Preparación del jardín',error)}
   finally{w.preparandoDibujo=false;w.calentando=null}
 })
 return w.calentando
}
cambiar('async function switchSpace(id,opts={}){',[esperarProgramasES,subirTexturasES,anticiparSombrasES,compilarJardinES,anticiparDibujoES,prepararJardin,'async function switchSpace(id,opts={}){'].join('\n'))
cambiar(' acercarDetalleES(c,ahora)\n mirarPorUmbral()',[
 ' if(c.anticiparES&&!selected){',
 "  try{c.anticiparES()}catch(e){console.warn('Primer dibujo del jardín',e)}",
 ' }',
 ' acercarDetalleES(c,ahora)',
 ' mirarPorUmbral()'
].join('\n'))
cambiar(' world.ventanal?.cancelar?.();faunaJardin.liberar(world);',
 ' for(const mat of world.sombrasES||[])mat.dispose()\n world.ventanal?.cancelar?.();faunaJardin.liberar(world);')
cambiar('  drawMap();resize();renderer.shadowMap.needsUpdate=true;terminarLlegada(token);',[
 '  drawMap();resize();renderer.shadowMap.needsUpdate=true;',
 '  if(id==="garden"){await prepararJardin(world,camera);if(token!==cambioActual)return}',
 '  terminarLlegada(token);'
].join('\n'))

// Anticipar la luz de cada volumen sin sustituir la foto hasta que esté lista.
cambiar('const scene=await window.baseES.forma(THREE,id)',[
 'const scene=await window.baseES.forma(THREE,id)',
 '     if(!w.disposed&&!final&&w.prepararVista){',
 '       scene.traverse(o=>{if(o.isMesh)focoDeCarril(w,obra,o.material)})',
 '       await w.prepararVista(scene)',
 '     }'
].join('\n'))
function prepararVistas(w){
 if(!renderer.compileAsync||!renderer.extensions.has('KHR_parallel_shader_compile'))return
 w.prepararVista=async grupo=>{
  if(w!==world||w.disposed)return
  try{await renderer.compileAsync(grupo,camera,w.scene)}
  catch(e){console.warn('Luz de la obra',e)}
 }
}
cambiar('api.ambientar(world);evictOldWorldsIfNeeded(cacheKey);','api.ambientar(world);prepararVistas(world);evictOldWorldsIfNeeded(cacheKey);')
cambiar('async function prepararJardin(w,cam){',prepararVistas.toString()+'\nasync function prepararJardin(w,cam){')
// Las sombras diminutas ya tienen un plano de contacto en el suelo. Reducir
// el coste de las sombras lejanas y el ruido de textura menor que un píxel.
cambiar("H=cv.height=ave?512:1024\n  const g=cv.getContext('2d',{alpha:false})",
 "H=cv.height=ave?512:1024\n  const g=cv.getContext('2d',{alpha:false,willReadFrequently:!ave})")
cambiar('for(let i=0;i<14900;i++){','const motas=window.baseES.movil?1600:14900\n  for(let i=0;i<motas;i++){')
cambiar('for(let i=0;i<9400;i++)mancha','const gotas=window.baseES.movil?1400:9400\n   for(let i=0;i<gotas;i++)mancha')
cambiar('body.castShadow=body.receiveShadow=true','body.receiveShadow=true;body.castShadow=!window.baseES.movil')
cambiar('const periodo=c.modo===','const periodo=movilES&&world.id==="garden"&&!selected?64:c.modo===')
cambiar('alphaTest:.29,alphaToCoverage:true','alphaTest:.29,alphaToCoverage:!window.baseES.movil||devicePixelRatio<2')

// En las salas interiores preparar el vidrio y las aves del patio antes de
// mover la cámara. No descargar la sala contigua por un vistazo de paso.
cambiar('setTimeout(()=>{if(!w.disposed)faunaJardin.patio(w,n,margen,largoExterior)},2450)',
 'if(!w.disposed)faunaJardin.patio(w,n,margen,largoExterior)')
// Preparar el jardín sin detener el dibujo ni los controles del interior.
cambiar('   evictOldWorldsIfNeeded(world.id)\n  }\n }).catch(e=>{p.intentar=',[
 '   evictOldWorldsIfNeeded(world.id)',
 '   if(nueva.id==="garden"){',
 '    const cam=camera.clone(false),q=nueva.salidas.find(x=>x.ala===world.id)',
 '    if(q)cam.position.set(q.x,q.y+1.6,q.z)',
 '    prepararJardin(nueva,cam)',
 '   }',
 '  }',
 ' }).catch(e=>{p.intentar='
].join('\n'))
cambiar('  const meta=d<3.96||depth>-.01&&enfrente?1:0',
 '  const meta=!unionActiva.vecina.calentando&&(d<3.96||depth>-.01&&enfrente)?1:0')
cambiar(' const p=cerca\n prepararConexion(p)',[
 ' const p=cerca',
 ' if(!movilES||d<(p.ala==="garden"?6.2:3.8)||solicitudPaso===p)prepararConexion(p)'
].join('\n'))
cambiar('if(d<5.5&&worlds[p.ala]&&!unionActiva)', 'if(d<(movilES?3.7:5.5)&&worlds[p.ala]&&!unionActiva)')
async function prepararInterior(w,cam){
 if(w.interiorListo||!w.prepararVista)return
 w.preparandoDibujo=true
 try{
  if(visitMode!=="mute")prepararCompaniaES()
  api.elegirDistancia(w,cam,renderer.domElement.height,null)
  await w.prepararVista(w.scene)
  w.interiorListo=true
 }finally{w.preparandoDibujo=false}
}
cambiar('async function prepararJardin(w,cam){',prepararInterior.toString()+'\nasync function prepararJardin(w,cam){')
cambiar('if(id==="garden"){await prepararJardin(world,camera);if(token!==cambioActual)return}',[
 'if(id==="garden")await prepararJardin(world,camera)',
 '  else if(!opts.cruce)await prepararInterior(world,camera)',
 '  if(token!==cambioActual)return'
].join('\n'))

// Conservar el lado de Floki y el instante de cada paso al cruzar el umbral.
// Las salas tienen sistemas de coordenadas distintos.
function cruzarConGuias(anterior){
 const actual=world.companions,origen=anterior.companions
 if(!actual||!isPlayerMode())return
 actual.ladoFloki=origen?.ladoFloki||1
 actual.enMarcha=false
 for(const clave of ['father','dog']){
  const guia=actual[clave],antes=origen?.[clave]
  if(!guia.visible)continue
  const p=clave==='dog'&&visitMode==='avatar'?avatarDogTarget():state.player
  guia.position.copy(p)
  guia.rotation.y=antes?.rotation.y??state.avatarHeading
  const de=antes?.userData.rig.pasoES,hacia=guia.userData.rig.pasoES
  if(hacia){
   hacia.x=p.x;hacia.z=p.z
   hacia.tiempo=de?.tiempo??0;hacia.peso=de?.peso??0
  }
 }
}
cambiar('function alOtroLado(pose){',cruzarConGuias.toString()+'\nfunction alOtroLado(pose){')
cambiar('state.player.copy(pie);state.avatarHeading=yaw+Math.PI;placeAvatar()',
 'state.player.copy(pie);state.avatarHeading=yaw+Math.PI;placeAvatar();cruzarConGuias(anterior)')
// La vista exterior se dibuja sobre un plano. La cámara de seguimiento debe
// quedar dentro del pasillo aunque las hojas de la puerta estén abiertas.
cambiar('if(!q.abierta)t=Math.min(t,contraCajaES(p.x-q.x,p.z-q.z-q.s*q.l,dx,dz,q.r+.24,.38))',[
 'const dentro=(p.z-q.z)*q.s<q.l',
 '   if(!q.abierta||dentro&&q.s*dz>0)t=Math.min(t,contraCajaES(p.x-q.x,p.z-q.z-q.s*q.l,dx,dz,q.r+.24,q.abierta?.16:.38))'
].join('\n'))

// En pantallas densas reservar más píxeles para el reposo. Durante un giro
// reducir el trabajo redundante de pelo y sombras antes de bajar la resolución.
cambiar('state.pixelScale=innerWidth<700?1.5:innerWidth<1100?1.65:1.85;', 'state.pixelScale=movilES?1.85:innerWidth<1100?1.65:1.85;')
cambiar('const techo=modo===3?3:modo===1||modo===2||nivel===-1?2:limite',
 'const techo=modo===3?3:movilES&&modo===1?2.45:modo===1||modo===2||nivel===-1?2:limite')
cambiar('[.92,1.28,1.20,1.88],[.54,.74,.76,1.16]', '[.88,1.42,1.20,2.1],[.58,.98,.85,1.48]')
cambiar('failIfMajorPerformanceCaveat:true,antialias:true,powerPreference:', 'failIfMajorPerformanceCaveat:true,antialias:!movilES||devicePixelRatio<2,powerPreference:')
cambiar('root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})',
 "root.traverse(o=>{if(o.isMesh){o.castShadow=!o.name.endsWith('_hebras')&&o.material.name!=='cristal';o.receiveShadow=true}})")
// Repartir el avance de una muesca de rueda o una pulsación corta entre
// fotogramas. El mando, una nueva ruta o un cambio de sala lo anulan.
function pasoCortoES(duracion){
 const anterior=state.pasoCortoES||0
 cancelNavigation()
 state.pasoCortoES=THREE.MathUtils.clamp((duracion*anterior>0?anterior:0)+duracion,-.36,.36)
}
function avanzarCortoES(dt){
 const resto=state.pasoCortoES
 const tramo=Math.sign(resto)*Math.min(Math.abs(resto),dt)
 move(Math.sign(tramo),0,Math.abs(tramo))
 state.pasoCortoES=resto-tramo
}
// El teclado, el mando y las rutas al tocar el suelo usan el mismo paso (m/s).
cambiar('function move(forward,side,dt){', [
 pasoCortoES.toString(),avanzarCortoES.toString(),
 "function velocidadPaseoES(){return visitMode==='floki'?2.25:1.8}",
 'function move(forward,side,dt){'
].join('\n'))
cambiar('function pararPasos(){','function pararPasos(){\n state.pasoCortoES=0')
cambiar('state.transition=null;state.walkBlend=0;enter();','state.transition=null;state.walkBlend=0;state.pasoCortoES=0;enter();')
const alturaRueda='if(Math.abs(state.pitch)>0.06)adjustCameraElevation(dir*Math.sin(state.pitch)*0.55);'
cambiar('move(dir*Math.cos(state.pitch),0,.24);\n   '+alturaRueda, [
 'if(isPlayerMode()&&!reduced.matches){',
 '    '+alturaRueda,
 '    pasoCortoES(dir*Math.cos(state.pitch)*.24)',
 '   }else{',
 '    move(dir*Math.cos(state.pitch),0,.24);',
 '    '+alturaRueda,
 '   }'
].join('\n'))
cambiar('state.shiftHeld=false;state.keys.clear();state.pointers.clear();',
 'state.shiftHeld=false;state.pasoCortoES=0;state.keys.clear();state.pointers.clear();')
cambiar('state.lastFrame=0;state.keys.clear();if(document.hidden)stopTour();',
 'state.lastFrame=0;state.pasoCortoES=0;state.keys.clear();if(document.hidden)stopTour();')
cambiar('}else if(!selected&&state.walkTarget){avanzarPasos(dt)}', [
 '}else if(!selected&&state.walkTarget){avanzarPasos(dt)}',
 'else if(!selected&&isPlayerMode()&&state.pasoCortoES)avanzarCortoES(dt);'
].join(''))
cambiar("if(performance.now()-inicio<130)pisar(k,k==='forward'||k==='back'?.105:.185)",[
 "if(performance.now()-inicio<130){",
 "   const recto=k==='forward'||k==='back'",
 "   if(recto&&isPlayerMode()&&!reduced.matches)pasoCortoES(k==='forward'?.105:-.105)",
 "   else pisar(k,recto?.105:.185)",
 '  }'
].join('\n'))
cambiar("else move(direction==='forward'?1:direction==='back'?-1:0,direction==='right'?1:direction==='left'?-1:0,.016);",[
 "else if(isPlayerMode()&&!reduced.matches&&(direction==='forward'||direction==='back'))pasoCortoES(direction==='forward'?.016:-.016);",
 "   else move(direction==='forward'?1:direction==='back'?-1:0,direction==='right'?1:direction==='left'?-1:0,.016);"
].join('\n'))
cambiar("(visitMode==='floki'?3.15:2.4)", 'velocidadPaseoES()')
cambiar('||state.shiftHeld)?1.68:1;', '||state.shiftHeld)?(playerMode?1.4:1.68):1;')
cambiar('const tope=ultimo?Math.min(2.46,Math.sqrt(4.85*dist)):2.22', [
 'const crucero=avatar?velocidadPaseoES():2.22',
 ' const tope=ultimo?Math.min(crucero,Math.sqrt((avatar?7.2:4.85)*dist)):crucero'
].join('\n'))
cambiar('const step=Math.min(distance,dt*1.85);','const step=Math.min(distance,dt*2.08,distance*(1-Math.exp(-11*dt)));')
// Al girar con las flechas, dejar que la cámara de seguimiento interpole una sola vez.
cambiar("state.yaw+=(k==='izquierda'?1:-1)*1.02*dt\n  lookCamera()", "state.yaw+=(k==='izquierda'?1:-1)*1.02*dt\n  if(!isPlayerMode())lookCamera()")
cambiar('const walking=!selected&&state.time-state.movingAt<.18;', 'const walking=!selected&&state.time-state.movingAt<.095;')
cambiar('if(!selected){state.avatarHeading=state.yaw+Math.PI;controlled.rotation.y+=',
 'if(!selected){if(!state.walkTarget)state.avatarHeading=state.yaw+Math.PI;controlled.rotation.y+=')
// Al abandonar la bienvenida, Floki ya mira hacia la marcha, igual que Enric.
cambiar("else if(isPlayerMode())updateAvatar(0);",[
 'else if(isPlayerMode()){',
 '  const c=world.companions',
 '  for(const guia of c.chars)if(guia.visible)guia.rotation.y=state.yaw+Math.PI',
 '  c.enMarcha=false;c.dogWalk=0',
 '  updateAvatar(0)',
 ' }'
].join('\n'))
// Floki mantiene el lado elegido hasta que una pared le obliga a cambiar.
cambiar('for(const [x,z] of [[.95,-.35],[-.95,-.35],[.53,.73],[-.53,.73],[0,.78],[0,-.78],[0,0]]){', [
 'const lado=world.companions?.ladoFloki||1',
 ' for(const [x,z] of [[.95*lado,-.35],[.59*lado,.42],[-.95*lado,-.35],[-.59*lado,.42],[0,.78],[0,-.78],[0,0]]){'
].join('\n'))
cambiar('if(pasoLibre(p,t,.28)&&limiteMurosES(p,t.x-p.x,t.z-p.z,.15,world)===1)break',
 'if(pasoLibre(p,t,.28)&&limiteMurosES(p,t.x-p.x,t.z-p.z,.15,world)===1){if(x&&world.companions)world.companions.ladoFloki=Math.sign(x);break}')
const antiguoPaso=fuente.split('\n').find(linea=>linea.includes('if(distance>.08&&!selected){const step='))
cambiar(antiguoPaso,[
 '  const camina=distance>(c.enMarcha?.035:.075)&&!selected',
 '  c.enMarcha=camina',
 '  if(camina){',
 '   const giro=shortest(dog.rotation.y,Math.atan2(delta.x,delta.z))',
 '   const ritmo=3.2*(.33+.67*Math.max(0,Math.cos(giro)))',
 '   const step=Math.min(distance*(1-Math.exp(-7*dt)),dt*ritmo)',
 '   dog.rotation.y+=THREE.MathUtils.clamp(giro*(1-Math.exp(-11*dt)),-dt*6.4,dt*6.4)',
 '   dog.position.addScaledVector(delta,step/distance)',
 '   if(world.heightAt)dog.position.y=world.heightAt(dog.position.x,dog.position.z)',
 '  }'
].join('\n'))
cambiar('c.dogWalk||0,distance>.08&&!selected?1:0','c.dogWalk||0,camina?1:0')
// En disco el navegador impide usar un WebP vecino directamente en WebGL.
// Empaquetar las dos tomas de archivo como las demás texturas de la visita.
// La web conserva sus miniaturas y solo descarga la foto al acercarse.
for(const id of ['015122','015202']){
 const url='assets/arc-'+id+'.webp'
 const foto=fs.readFileSync(path.join('dist',url)).toString('base64')
 fs.writeFileSync('dist/entradas/ligera/texturas/arc-'+id+'.js',
  'window.recurso["'+url+'"]="data:image/webp;base64,'+foto+'";\n')
}
cambiar('if(formatosES.has(texturas[url])){',[
 "const fotoArchivo=/assets\\/arc-(015122|015202)\\.webp$/.test(url)",
 " if(fotoArchivo&&location.protocol==='file:')texturas[url]='entradas/ligera/texturas/'+url.slice(7,-5)+'.js'",
 " else if(fotoArchivo||formatosES.has(texturas[url])){"
].join('\n'))
cambiar("if(location.protocol!=='file:'&&!formatosES.has(texturas[url]))im.src=url",
 "if(fotoArchivo&&location.protocol!=='file:')im.src=url.replace('/arc-','/thumb-')\n else if(location.protocol!=='file:'&&!formatosES.has(texturas[url]))im.src=url")

// Usar la posición del visitante. Mantener la foto como botón durante la
// marcha y abrir la obra cuando se detiene a mirarla. Cerrar inhibe la reapertura.
cambiar('if(!isEmbeddedView)return false','const conGuia=isPlayerMode()\n    if(!isEmbeddedView&&!conGuia&&!w?.isWallWork)return false')
cambiar('if(isEmbeddedView)return\n  const isChar=nearest', 'if(isEmbeddedView||playerMode||nearest.isWallWork)return\n  const isChar=nearest')
cambiar("if(isEmbeddedView){\n  $('nearby-work').hidden=true;", "if(isEmbeddedView||playerMode||nearest.isWallWork){\n  $('nearby-work').hidden=true;")
cambiar("const limite=w.isWallWork?1.95:w.kind==='mobile'?2.35:2.08",
        "const limite=(w.isWallWork?1.95:w.kind==='mobile'?2.35:2.08)+(conGuia?.97:0)")
cambiar('const visible=frente>.72&&distancia<limite+.85','const visible=frente>(conGuia?.59:.72)&&distancia<limite+.85')
cambiar('recorrido<.16||!visible','(!conGuia&&recorrido<.16)||!visible')
cambiar('frente<.89||state.walkTarget','frente<(conGuia?.71:.89)||state.walkTarget')
cambiar('if(ahora-pausa<520)return false','if(ahora-pausa<(conGuia?740:520))return false')
cambiar("aviso.querySelector('img').src=f.fotos[0].mini", [
  "aviso.classList.toggle('con-figura',conGuia)",
  "      aviso.classList.toggle('en-pared',!!w.isWallWork)",
  "      aviso.querySelector('img').src=f.fotos[0].mini",
  "      aviso.querySelector('small').textContent=f.modelo?'Ver en 360°':'Ver obra completa'"
].join('\n'))
cambiar("state.panVelY=0;state.autoOrbit=false;\n if($('orbit-auto'))",[
  'state.panVelY=0;',
  ' state.sentidoGiro=1;',
  " state.autoOrbit=!!(isPlayerMode()&&!reduced.matches&&detalleES.activo()&&!isFlatArt(w)&&w.kind!=='character');"," if($('orbit-auto'))"
].join('\n'))
cambiar("if($('orbit-auto'))$('orbit-auto').setAttribute('aria-pressed','false');\n if(opts.resetCollapse",
  "if($('orbit-auto'))$('orbit-auto').setAttribute('aria-pressed',String(state.autoOrbit));\n if(opts.resetCollapse")
cambiar('if(state.autoOrbit&&!isFlatArt(selected)){','if(state.autoOrbit&&!isFlatArt(selected)&&!hasDialog()&&!document.hidden){')
cambiar('const nextAng=state.targetOrbitAngle+dt*.265;', 'const nextAng=state.targetOrbitAngle+dt*.21*(state.sentidoGiro||1);')
cambiar('state.targetOrbitAngle=clampOrbitAngleForWork(selected,state.targetOrbitAngle-dt*0.42);',
        'state.sentidoGiro=-(state.sentidoGiro||1);state.targetOrbitAngle=clampedAng;')
cambiar("leyenda.textContent='Arrastra para girar'", "leyenda.textContent=state.autoOrbit?'Arrastra para controlar el giro':'Arrastra para girar'")
// El mismo control de iluminación se alcanza también al caminar con los guías.
cambiar("$('quick-light-btn').onclick=()=>cycleTimeOfDay();", "$('quick-light-btn').onclick=()=>{desplegarLuz(panelLuz.hidden);if(!panelLuz.hidden)$('cerrar-luz').focus({preventScroll:true})};")
cambiar("$('quick-light-label').textContent=TIME_MODES[mode].label;", "$('quick-light-label').textContent='Luz · '+TIME_MODES[mode].label;")
cambiar("$('quick-light-btn').setAttribute('aria-pressed',String(mode!=='day'));", "$('quick-light-btn').setAttribute('aria-label','Iluminación · '+TIME_MODES[mode].label);")
cambiar("panelLuz.hidden=!abrir","panelLuz.hidden=!abrir\n $('quick-light-btn')?.setAttribute('aria-expanded',String(abrir))")
cambiar("!controlesLuz.contains(e.target)","!controlesLuz.contains(e.target)&&!e.target.closest('#quick-light-btn')")
cambiar("abrirLuz:$('quick-options-btn')","abrirLuz:$('quick-light-btn')")
cambiar('resumen:()=>({espacio:world?.id', 'resumen:()=>({giro:state.autoOrbit,angulo:state.orbitAngle,cerca:state.nearbyWork?.code,camara:world?.lineaDeVista?.value.w,espacio:world?.id')
// En ambas salas y en ambos modos se usa la toma íntegra de archivo.
// Coordenadas medidas sobre las fotografías de 1600 × 1067. La V de Three
// se cuenta desde abajo. La ficha y las miniaturas conservan el negativo entero.
const lineaArt=fuente.split('\n').find(linea=>linea.startsWith('const ART=['))
const catalogo=JSON.parse(lineaArt.slice('const ART='.length,-1))
for(const obra of catalogo){
  if(obra.code==='PIN-014'){
    obra.image='assets/arc-015122.webp'
    obra.aspect=1.14
    obra.uvCrop=[246/1600,86/1067,1076/1600,927/1067]
  }else if(obra.code==='PIN-060'){
    obra.image='assets/arc-015202.webp'
    obra.aspect=1
    obra.uvCrop=[263/1600,68/1067,979/1600,972/1067]
  }else if(obra.kind==='drawing'&&obra.aspect===1.52){
    obra.uvCrop=[0,0,1,1]
    obra.aspect=1.5
  }
}
cambiar(lineaArt,'const ART='+JSON.stringify(catalogo)+';')
cambiar("addPainting(world,'painting1',[-4.8,1.72,-19.82],0,1.18,1.18)", "addPainting(world,'painting1',[-4.8,1.72,-19.82],0,1.3452,1.18)")
cambiar("if(mountType==='tondo'){\n    texture.offset.set", "if(mountType==='tondo'&&data.code!=='PIN-060'){\n    texture.offset.set")
// Las cuatro esquinas del marco no son paralelas en la toma. Interpolar
// sobre su superficie evita perder el listón izquierdo o mostrar pared.
function montarMarcoCompleto(w,h){
 const geo=new THREE.PlaneGeometry(w,h,12,12)
 const uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i),v=uv.getY(i)
  const x=(289+1011*u)*(1-v)+(246+1076*u)*v
  const y=(981-8*u)*(1-v)+(61-7*u)*v
  uv.setXY(i,x/1600,1-y/1067)
 }
 return geo
}
const marcaMarco="}else if(mountType==='artistFrame'){"
cambiar(marcaMarco,marcaMarco+montarMarcoCompleto.toString()+
  "\n   const soporte=()=>data.code==='PIN-014'?montarMarcoCompleto(w,h):new THREE.PlaneGeometry(w,h);")
cambiar('const uv=uvOverride||data.uvCrop||null;', "const uv=data.code==='PIN-014'?null:uvOverride||data.uvCrop||null;")
const inicioMarco=fuente.indexOf('box(gAi3d,[w,h,0.042]',fuente.indexOf(marcaMarco))
const finMarco=fuente.indexOf("}else if(mountType==='drawing')",inicioMarco)
const marco=fuente.slice(inicioMarco,finMarco)
if(inicioMarco<0||finMarco<0||marco.split('new THREE.PlaneGeometry(w,h)').length!==3)throw Error('Revisar el soporte de marcos')
cambiar(marco,marco.replaceAll('new THREE.PlaneGeometry(w,h)','soporte()'))

// Compensar la luz de captura en sRGB como en color-obra.css. La iluminación
// de la sala vuelve a actuar en lineal, tanto en el mapa de color como en el emisivo.
function luzDeArchivo(material,referencia){
 const valores=referencia==='PIN-014'?[1,1.46,1.56]:[1.30,1.12,1.38]
 const anterior=material.onBeforeCompile,clave=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>clave+'-archivo-'+referencia
 material.onBeforeCompile=function(shader,renderer){
  anterior.call(this,shader,renderer)
  shader.uniforms.reveladoES={value:new THREE.Vector3(...valores)}
  shader.fragmentShader=[
   'uniform vec3 reveladoES;',
   'vec4 luzDeArchivoES(vec4 texel){',
   ' vec3 c=sRGBTransferOETF(texel).rgb;',
   ' c=clamp((c*reveladoES.x-.5)*reveladoES.y+.5,0.,1.);',
   ' float gris=dot(c,vec3(.213,.715,.072));',
   ' c=mix(vec3(gris),c,reveladoES.z);',
   ' return sRGBTransferEOTF(vec4(clamp(c,0.,1.),texel.a));',
   '}',
   shader.fragmentShader.replace('#include <map_fragment>',THREE.ShaderChunk.map_fragment.replace(
      'texture2D( map, vMapUv )','luzDeArchivoES(texture2D( map, vMapUv ))'))
     .replace('#include <emissivemap_fragment>',THREE.ShaderChunk.emissivemap_fragment.replace(
      'texture2D( emissiveMap, vEmissiveMapUv )','luzDeArchivoES(texture2D( emissiveMap, vEmissiveMapUv ))'))
  ].join('\n')
 }
}
const texturaMarco='const texture=laminaDeSala(world,g,data.image);'
cambiar(texturaMarco,luzDeArchivo.toString()+'\n'+texturaMarco)
const finSoporte='  }\n }\n return {gAi3d,gBillboard,mountType};'
cambiar(finSoporte,[
 '  }',
 "  if(data.code==='PIN-014'||data.code==='PIN-060'){",
 '   for(const grupo of [gAi3d,gBillboard])grupo.traverse(obj=>{',
 '    if(obj.material?.map===texture)luzDeArchivo(obj.material,data.code)',
 '   })',
 '  }',
 ' }',
 ' return {gAi3d,gBillboard,mountType};'
].join('\n'))

// Conservar el papel entero y separar el marco de los controles.
const inicial=fuente.indexOf('    const [x0,y0,x1,y1]=ficha.fotos[indice].recorte')
const final=fuente.indexOf('    const nuevo=',inicial)
if(inicial<0||final<inicial)throw Error('Revisar el encuadre')
fuente=fuente.slice(0,inicial)+'    const encuadre=w<700?.98:.93\n'+fuente.slice(final).replace('dx-h*state.inspectPanX','-h*state.inspectPanX').replace('dy+h*state.inspectPanY','h*state.inspectPanY')
// La misma intensidad y dirección regulan la luz principal del estudio.
cambiar("luz.position.set(-2.2,3.8,3.2).applyAxisAngle(THREE.Object3D.DEFAULT_UP,ang*.38)", [
  "const focos=apiWorld.iluminacionObras,dir=focos.giro.value",
  "    const dia=world.horaReal??1",
  "    luz.intensity=1.42*focos.potencia.value",
  "    luz.color.set(0xfff5e9).lerp(estudio.calida??=new THREE.Color(0xffbd83),Math.sin(Math.PI*dia)*.65)",
  "    luz.position.set(-2.2,3.8,3.2).applyAxisAngle(THREE.Object3D.DEFAULT_UP,ang*.38+Math.atan2(dir.y,dir.x))"
].join('\n'))
cambiar("escena.environmentIntensity=.4","escena.environmentIntensity=.26+.14*dia")

// Arquitectura de las seis naves. El suelo transitorio solo recibe sombras y
// pulsaciones. Evitar crear seis lienzos de 1024² que el atlas sustituía.
function sustituirTramo(inicio,fin,texto){
 const a=fuente.indexOf(inicio),b=fuente.indexOf(fin,a+inicio.length)
 if(a<0||b<=a)throw Error('Revisar el visor en '+inicio)
 cambiar(fuente.slice(a,b),texto+'\n')
}
const interiores=fs.readFileSync(path.join(__dirname,'interiores.js'),'utf8').replaceAll('\r\n','\n')
sustituirTramo('function addFramedMolding(','function enhanceIndoorArchitecture(','')
sustituirTramo('function texturaSuelo(m,world){','function proyectarClaraboya(',interiores)
sustituirTramo('function getTravertineFloorMaterial(','function getWallShadowTexture()',[
 'function getTravertineFloorMaterial(){return new THREE.MeshBasicMaterial({visible:false})}',
 'const getOakParquetFloorMaterial=getTravertineFloorMaterial'
].join('\n'))
cambiar('let travertineFloorCache=null,pedestalStoneMatCache=null,oakFloorCache=null,','let pedestalStoneMatCache=null,')
cambiar("  if(k==='suelo')texturaSuelo(m,w)\n",'')
cambiar(" const exterior=vistaPatio(plan.num)",[
 " const exterior=vistaPatio(plan.num)",
 " const piedra=plan.num>30?mapaInterior('caliza').catch(()=>null):null"
].join('\n'))
cambiar(' await Promise.all([...loads,amueblar(w)])',[
 ' const [caliza]=await Promise.all([piedra,...loads,amueblar(w)])',
 ' if(plan.num>30)revestirNave(w,grupo,caliza)'
].join('\n'))
// El dibujo se sigue agrupando por material en mallas instanciadas.
sustituirTramo(" const madera=await imagenNatural('roble',true)",' // Cada material se dibuja',[
 " const madera=await mapaInterior('roble')",
 ' if(w.disposed){madera.dispose();return}',
 ' const {roble,acero,metal,caucho}=materialesBanco(madera)'
].join('\n'))
sustituirTramo('  function banco(b){','  function taburete(',
 '  const banco=b=>montarBanco(b,tablero,torno,roble,acero,metal,caucho)')
// Un segmento para cada bisel y uno para el paño plano. Los vértices
// duplicados en los cantos comparten normal y conservan la curva del reflejo.
cambiar('new THREE.BoxGeometry(x,y,z,7,7,7)','new THREE.BoxGeometry(x,y,z,3,3,3)')
cambiar('   const pasos=[0,.37,.73,1]\n','')
sustituirTramo('     const ix=Math.round((1-Math.abs(u[k]/dims[k]))','    }\n    v.copy(u).clamp',
 '     u[k]=Math.sign(u[k])*(dims[k]-(Math.abs(u[k])<dims[k]*.5?b:0))')
cambiar('asiento,72,','asiento,36,')
cambiar('r*.724,h-.045]],56,','r*.724,h-.045]],28,')
cambiar('[0,l]],14,tono,v.normalize())','[0,l]],10,tono,v.normalize())')
// La sombra rectangular de las peanas reemplaza los planos circulares.
const sombraPeana='softShadow(world.scene,position[0],position[2],Math.max(1.18,Math.max(pedW,pedD)*2.08),.26);'
cambiar(sombraPeana,"if(!naves[world.id]||effPedH<=0||opts.mount==='wood_stool')"+sombraPeana)
cambiar("const data=k==='patio'?patioContinuo(raw):abrirHueco(",
 "const data=k==='led'&&plan.num>30?frenteLentes(raw):k==='patio'?patioContinuo(raw):abrirHueco(")
const cable=' rod(world.scene,[anchorPos[0],ceilingY,anchorPos[2]],anchorPos,'
cambiar(cable," if(world.id==='mobiles')(world.suspensiones??=[]).push(anchorPos)\n else"+cable)
cambiar("if(levelTag!=='branch'){const mount=", "if(world.id!=='mobiles'&&levelTag!=='branch'){const mount=")
cambiar("   if(o.isLight&&o.shadow?.map){","   if(o.isInstancedMesh)o.dispose()\n   if(o.isLight&&o.shadow?.map){")

// En las dos salas de obra plana las mamparas opacas atraviesan la nave.
// Se descarta el grupo entero solo cuando la proyección de su caja (marco,
// aplique y cartela incluidos) cabe en la zona sólida de una misma mampara.
function dibujarNaveES(w,cam){
 if(!w.tabiques||(w.id!=='paintings'&&w.id!=='drawings')||selected){
  renderer.render(w.scene,cam)
  return
 }
 if(!w.cajasES){
  w.cajasES=[]
  for(const obra of w.works){
   if(!obra.isWallWork||!obra.object)continue
   const caja=new THREE.Box3().setFromObject(obra.object)
   if(!caja.isEmpty())w.cajasES.push({grupo:obra.object,caja})
  }
  w.ocultasES=[]
 }
 const p=cam.position,ocultas=w.ocultasES
 try{
  for(const {grupo,caja:{min,max}} of w.cajasES){
   if(!grupo.visible)continue
   for(const m of w.tabiques){
    if(p.z<=m.z?min.z<=m.z+.01:max.z>=m.z-.01)continue
    const a=(m.z-p.z)/(min.z-p.z),b=(m.z-p.z)/(max.z-p.z)
    const izq=m.x-m.w*.5+.12,der=m.x+m.w*.5-.12
    if(p.x+(min.x-p.x)*a<izq||p.x+(min.x-p.x)*b<izq||
       p.x+(max.x-p.x)*a>der||p.x+(max.x-p.x)*b>der||
       p.y+(min.y-p.y)*a<.16||p.y+(min.y-p.y)*b<.16||
       p.y+(max.y-p.y)*a>3.45||p.y+(max.y-p.y)*b>3.45)continue
    grupo.visible=false
    ocultas.push(grupo)
    break
   }
  }
  renderer.render(w.scene,cam)
 }finally{
  for(const grupo of ocultas)grupo.visible=true
  ocultas.length=0
 }
}
cambiar('function dibujarPaseo(ahora){',dibujarNaveES.toString()+'\nfunction dibujarPaseo(ahora){')
cambiar('renderer.render(world.scene,entradaES.camara(ahora))','dibujarNaveES(world,entradaES.camara(ahora))')
// El travelling también cuenta como movimiento. No subir la resolución
// de reposo ni cargar originales mientras se presenta la elección.
cambiar('c.quietaES=ahora-c.reposoES>=520','c.quietaES=!entradaES.animando(ahora)&&ahora-c.reposoES>=520')
cambiar('medirCadencia(c,ahora,entered&&!state.transition&&!document.hidden&&!hasDialog())',
 'medirCadencia(c,ahora,entered&&!state.transition&&!document.hidden&&(entradaES.activa()||!hasDialog()))')
// Reaccionar antes a varios fotogramas lentos. Exigir margen sostenido
// antes de recuperar detalle y conservar intactos los modos manuales.
cambiar('c.media>38?ms:-1.7*ms','c.media>(c===cadencia?26:38)?ms:-1.7*ms')
cambiar('c.media<24?ms:-3.2*ms','c.media<(c===cadencia?19:24)?ms:-3.2*ms')
cambiar('c.media>55?570:1250','c.media>45?340:760')
cambiar('renderer.setPixelRatio(ratio);renderer.setSize(width,height,false);',
 'renderer.setDrawingBufferSize(width,height,ratio);')
// Preparar los reflejos con la misma textura de entorno que recibirá
// el visitante al cruzar. Así Three.js no genera dos versiones de la luz.
const inicioEntorno=fuente.indexOf('  if(world.scene.environment&&!world.scene.userData.pmremApplied&&renderer){')
const finEntorno=fuente.indexOf('  if(setGardenTimeOfDay)setGardenTimeOfDay(world,timeOfDayMode,true);',inicioEntorno)
if(inicioEntorno<0||finEntorno<=inicioEntorno)throw Error('Revisar el entorno de la sala')
const entornoES=fuente.slice(inicioEntorno,finEntorno)
cambiar(entornoES,'  prepararEntornoES(world)\n')
cambiar('async function esperarProgramasES(w){','function prepararEntornoES(world){\n'+entornoES+'}\nasync function esperarProgramasES(w){')

// La vista a través de una puerta se dibuja además de la sala actual.
cambiar('const k=Math.min(1,1180/Math.max(v.res.x,v.res.y))',[
 'const techo=cadencia.modo==="alta"?1180:cadencia.nivel===2?640:movilES||cadencia.nivel===1?864:1180',
 ' const k=Math.min(1,techo/Math.max(v.res.x,v.res.y))'
].join('\n'))


// El ResizeObserver mantiene las proporciones. Evitar lecturas de diseño
// entre escrituras de la interfaz en cada fotograma.
cambiar("function getViewportAspect(){", "function getViewportAspect(){\n if(camera&&cadencia.aspectoES)return cadencia.aspectoES")
cambiar('renderer.setDrawingBufferSize(width,height,ratio);camera.aspect=width/height;',
 'const lienzo=renderer.getSize(cadencia.tamanoES??=new THREE.Vector2());if(lienzo.x!==width||lienzo.y!==height||renderer.getPixelRatio()!==ratio)renderer.setDrawingBufferSize(width,height,ratio);camera.aspect=cadencia.aspectoES=width/height;')
cambiar("if(renderer&&camera&&!reduced.matches){\n const vpEl=$('viewport');",
 "if(renderer&&camera&&!reduced.matches&&(state.viewOffsetX||state.viewOffsetY)){\n const vpEl=$('viewport');")
cambiar(" $('ver-plano').hidden=!world?.completa",
 " const plano=$('ver-plano');if(plano.hidden===Boolean(world?.completa))plano.hidden=!world?.completa")
cambiar('!entered||selected||document.hidden||hasDialog()||!touring||cinematicActive',
 '!touring||!entered||selected||document.hidden||hasDialog()||cinematicActive')
// Una vez acabada la presentación solo queda animar el fondo del selector.
// No atribuir esta pausa deliberada a falta de potencia del dispositivo.
cambiar('world.preparandoDibujo)return;const dt=',[
 'world.preparandoDibujo)return;',
 ' if(entradaES.activa()&&!entradaES.animando(now)&&now-state.lastFrame<31){cadencia.reloj=null;return}',
 ' const dt='
].join('\n'))

// Los cuatro acabados del umbral son idénticos en todas las naves.
cambiar('function texturaUmbral(k){',[
 'const mapasUmbralES=new Map()',
 'function texturaUmbral(k){',
 ' if(mapasUmbralES.has(k))return mapasUmbralES.get(k)'
].join('\n'))
cambiar(" const map=new THREE.CanvasTexture(can);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4\n return map",
 " const map=new THREE.CanvasTexture(can);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4\n mapasUmbralES.set(k,map)\n return map")
cambiar('const texs=new Set([','const texs=new Set([...mapasUmbralES.values(),')

// Solo hay una puerta al exterior activa. Conservar su programa al pasar
// de un lado al otro y soltar el búfer grande al alejarse.
cambiar('function prepararVentana(u){\n const {p,q,vecina,ocultos}=u\n const derecha=p.fondo',[
 'let marcoES',
 'function marcoJardinES(){',
 ' if(marcoES)return marcoES'
].join('\n'))
cambiar(' u.ventana={camera:new THREE.PerspectiveCamera(),mat,res,target,normal:derecha.material}',[
 ' return marcoES={camera:new THREE.PerspectiveCamera(),mat,res,target}',
 '}',
 'function prepararVentana(u){',
 ' const {p,q,vecina,ocultos}=u,derecha=p.fondo',
 ' const {mat}=u.ventana={...marcoJardinES(),normal:derecha.material}'
].join('\n'))
cambiar(' v.target.dispose();v.mat.dispose()',' v.target.setSize(1,1)')

// Proyectar las ocho esquinas del fondo de la puerta. Si la cámara entra
// en el marco, conservar todo el encuadre para evitar cortes en el cruce.
function recortarPasoES(u,cam,ancho,alto){
 const p=u.p
 const z=p.z+p.s*(p.l+.01)
 if((cam.position.z-z)*p.s>=-.12)return true
 const punto=u.puntoES??=new THREE.Vector4()
 cam.updateMatrixWorld(true)
 let izq=1,der=-1,abajo=1,arriba=-1,detras=0
 for(let i=0;i<8;i++){
  punto.set(p.x+(i&1?1:-1)*(p.r+.1),p.y+(i&2?p.h+.12:-.12),z+(i&4?.06:-.06),1)
  punto.applyMatrix4(cam.matrixWorldInverse).applyMatrix4(cam.projectionMatrix)
  if(punto.w<=0){detras++;continue}
  const x=punto.x/punto.w,y=punto.y/punto.w
  izq=Math.min(izq,x);der=Math.max(der,x)
  abajo=Math.min(abajo,y);arriba=Math.max(arriba,y)
 }
 if(detras)return detras!==8
 if(izq>=1||der<=-1||arriba<=-1||abajo>=1)return false
 const t=u.ventana.target
 const x=Math.max(0,Math.floor((1+izq)*.5*ancho)-3)
 const y=Math.max(0,Math.floor((1+abajo)*.5*alto)-3)
 const finX=Math.min(ancho,Math.ceil((1+der)*.5*ancho)+3)
 const finY=Math.min(alto,Math.ceil((1+arriba)*.5*alto)+3)
 t.scissor.set(x,y,finX-x,finY-y)
 t.scissorTest=true
 return true
}
cambiar('function mirarPorUmbral(){',recortarPasoES.toString()+'\nfunction mirarPorUmbral(){')
cambiar(' const cam=v.camera\n cam.copy(camera,false);cam.position.sub(offset)',[
 ' v.target.scissorTest=false',
 ' if(!recortarPasoES(u,camera,ancho,alto))return',
 ' const cam=v.camera',
 ' cam.copy(camera,false);cam.position.sub(offset)'
].join('\n'))


// La trama de las plumas usa la misma semilla para todas las aves.
// Las escamas de cada reptil, en cambio, siguen teniendo su propio dibujo.
cambiar('const faunaJardin=(()=>{','let plumajeES\nconst faunaJardin=(()=>{')
cambiar('const texs=new Set([...mapasUmbralES.values(),','const texs=new Set([plumajeES,...mapasUmbralES.values(),')
cambiar(' function atlas(tipo,semilla){',[
 ' function atlas(tipo,semilla,lienzo){',
 '  if(typeof tipo==="string"&&plumajeES)return plumajeES'
].join('\n'))
cambiar("const cv=document.createElement('canvas'),W=cv.width=512,H=cv.height=ave?512:1024",
 "const cv=lienzo||document.createElement('canvas'),W=cv.width=512,H=cv.height=ave?512:1024")
cambiar('  if(!ave)escudos(g,sala,tipo,ale)',[
 '  if(!ave)escudos(g,sala,tipo,ale)',
 '  if(lienzo)return g.getImageData(0,0,W,H)',
 '  return texturaPielES(cv,tipo)',
 ' }',
 ' function texturaPielES(cv,tipo){',
 '  const ave=typeof tipo==="string",sala=tipo>=2'
].join('\n'))
cambiar("  mapa.name=ave?'Plumaje':sala?'Manchas':'Escamas'",
 "  if(ave)plumajeES=mapa\n  mapa.name=ave?'Plumaje':sala?'Manchas':'Escamas'")

// Usar las mismas semillas, pinceles y dimensiones en ambos hilos.
cambiar("function escamasAla(tipo){\n const cv=document.createElement('canvas'),N=cv.width=cv.height=768",
 "function dibujarAlaES(tipo,cv){\n const N=cv.width=cv.height=768")
cambiar(" const tex=new T.CanvasTexture(cv)\n tex.name='Escamas alares'",[
 ' return cv',
 '}',
 'function escamasAla(w,tipo){',
 " const cv=lienzoFaunaES(w,'ala'+tipo)||dibujarAlaES(tipo,document.createElement('canvas'))",
 ' const tex=new T.CanvasTexture(cv)',
 " tex.name='Escamas alares'"
].join('\n'))
cambiar('function mariposa(tipo){','function mariposa(w,tipo){')
cambiar('cerrar(escamasAla(tipo),','cerrar(escamasAla(w,tipo),')
cambiar('||=mariposa(especie)','||=mariposa(w,especie)')
cambiar("function pelaje(){\n const cv=document.createElement('canvas'),n=cv.width=cv.height=512,ctx=cv.getContext('2d')",
 "function dibujarPelajeES(cv){\n const n=cv.width=cv.height=512,ctx=cv.getContext('2d')")
cambiar(" const tex=new T.CanvasTexture(cv)\n tex.name='Pelaje y pinceles de las orejas'",[
 ' return cv',
 '}',
 'function pelaje(w){',
 " const cv=lienzoFaunaES(w,'pelo')||dibujarPelajeES(document.createElement('canvas'))",
 ' const tex=new T.CanvasTexture(cv)',
 " tex.name='Pelaje y pinceles de las orejas'"
].join('\n'))
cambiar(' const rig=ardilla()',' const rig=ardilla(false,pelaje(w))')

// Empezar al pedir la parcela, antes de que llegue la geometría del jardín.
async function dibujarEnHiloES(w){
 if(!window.Worker||!window.OffscreenCanvas)return
 let url,hilo,reloj
 try{
  const fuente=[
   'const pi=Math.PI,tau=2*pi,s=Math.sin,c=Math.cos,lim=x=>Math.max(0,Math.min(1,x))',
   'const lerp=(x,y,t)=>x+(y-x)*t,window={baseES:{movil:'+window.baseES.movil+'}}',
   rng.toString(),escudos.toString(),atlas.toString(),dibujarAlaES.toString(),dibujarPelajeES.toString(),
   'const fotos={},cv=new OffscreenCanvas(512,1024)',
   'const leer=c=>c.getContext("2d").getImageData(0,0,c.width,c.height)',
   'for(let i=0;i<4;i++)fotos[i]=atlas(i,i,cv)',
   'for(let i=0;i<4;i++)fotos["ala"+i]=leer(dibujarAlaES(i,cv))',
   'fotos.pelo=leer(dibujarPelajeES(new OffscreenCanvas(512,512)))',
   'self.postMessage(fotos,Object.values(fotos).map(f=>f.data.buffer))'
  ].join('\n')
  url=URL.createObjectURL(new Blob([fuente],{type:'text/javascript'}))
  hilo=new Worker(url,{name:'Fauna del jardín'})
  w.cancelarPielES=null
  const fotos=await new Promise(ok=>{
   w.cancelarPielES=()=>ok(null)
   hilo.onmessage=e=>ok(e.data)
   hilo.onerror=e=>{e.preventDefault();ok(null)}
   hilo.onmessageerror=w.cancelarPielES
   reloj=setTimeout(w.cancelarPielES,5000)
  })
  if(fotos&&!w.disposed)w.texturasFaunaES=fotos
 }catch{/* Se preparan por turnos en la página. */}
 finally{
  clearTimeout(reloj)
  w.cancelarPielES=null
  hilo?.terminate()
  if(url)URL.revokeObjectURL(url)
 }
}
async function prepararTexturasFaunaES(w){
 await dibujarEnHiloES(w)
 if(w.disposed||w.texturasFaunaES)return
 // Sin lienzo en segundo plano, repartir los nueve dibujos entre fotogramas.
 const fotos=w.texturasFaunaES={}
 for(const clave of [0,1,2,3,'pelo','ala0','ala1','ala2','ala3']){
  await new Promise(r=>requestAnimationFrame(r))
  if(w.disposed)return
  const cv=document.createElement('canvas')
  if(typeof clave==='number')fotos[clave]=atlas(clave,clave,cv)
  else fotos[clave]=clave==='pelo'?dibujarPelajeES(cv):dibujarAlaES(Number(clave.at(-1)),cv)
 }
}
function lienzoFaunaES(w,clave){
 const imagen=w?.texturasFaunaES?.[clave]
 if(!imagen)return
 w.texturasFaunaES[clave]=null
 if(imagen.getContext)return imagen
 const cv=document.createElement('canvas')
 cv.width=imagen.width;cv.height=imagen.height
 cv.getContext('2d',{alpha:false}).putImageData(imagen,0,0)
 return cv
}
function pielES(w,tipo){
 if(typeof tipo==='string')return ave(tipo)
 const cv=lienzoFaunaES(w,tipo)
 return reptil(tipo,false,cv?texturaPielES(cv,tipo):null)
}
cambiar(' function provisiones(w,tipo){',[dibujarEnHiloES.toString(),prepararTexturasFaunaES.toString(),lienzoFaunaES.toString(),pielES.toString(),' function provisiones(w,tipo){'].join('\n'))
cambiar("mem.set(tipo,typeof tipo==='string'?ave(tipo):reptil(tipo))",'mem.set(tipo,pielES(w,tipo))')
cambiar(' return {suelo,senda,cielo,patio,apoyar,animar,detalle,liberar,ardillas,prado}',
 ' return {suelo,senda,cielo,patio,apoyar,animar,detalle,liberar,ardillas,prado,prepararTexturasFaunaES}')
cambiar('  w.pieles?.clear()','  w.cancelarPielES?.();w.texturasFaunaES=null;w.pieles?.clear()')
cambiar(' buildWoodenCaseta(world);',[
 ' const texturasFauna=faunaJardin.prepararTexturasFaunaES(world)',
 ' world.poblarES=[()=>addGardenBirds(world),()=>texturasFauna]',
 ' buildWoodenCaseta(world);'
].join('\n'))
// La caseta y el brocal comparten la primera de las cuatro pieles.
cambiar('const addLizard=(...args)=>faunaJardin.suelo(...args);',
 'const addLizard=(parent,pos,giro,escala,w)=>w.poblarES.push(()=>faunaJardin.suelo(parent,pos,giro,escala,w))')
cambiar(' world.poblarES=[\n  ()=>addGardenBirds(world),',' world.poblarES.push(')
cambiar('faunaJardin.prado(world)','')
cambiar('  ()=>addGardenAtmosphere(world)\n ]','  ()=>faunaJardin.prado(world),\n  ()=>addGardenAtmosphere(world)\n )')

// Las 144 consultas de altura de cada recorrido solo pueden tocar las
// piedras de su tramo. Mantener el raycaster original para el apoyo exacto.
function tramoMuroES(rocas,puntos){
 const zona=new T.Box3().setFromPoints(puntos).expandByScalar(.001)
 const candidatas=[]
 for(const roca of rocas){
  const {geometry:g,matrixWorld}=roca
  if(!g.index){candidatas.push(roca);continue}
  const limites=zona.clone()
  limites.min.y=-100;limites.max.y=100
  const {min,max}=limites.applyMatrix4(matrixWorld.clone().invert())
  const p=g.attributes.position.array,indices=g.index.array,tramo=[]
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
   if(Math.min(p[a],p[b],p[c])>max.x||Math.max(p[a],p[b],p[c])<min.x||
      Math.min(p[a+2],p[b+2],p[c+2])>max.z||Math.max(p[a+2],p[b+2],p[c+2])<min.z)continue
   tramo.push(indices[i],indices[i+1],indices[i+2])
  }
  if(!tramo.length)continue
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',g.attributes.position)
  geo.setIndex(tramo)
  geo.boundingSphere=g.boundingSphere
  const m=new T.Mesh(geo,roca.material)
  m.matrixWorld.copy(matrixWorld)
  candidatas.push(m)
 }
 return candidatas
}
cambiar(' function apoyar(w,grupo){',tramoMuroES.toString()+'\n function apoyar(w,grupo){')
cambiar('  function altura(x,z,ini,fin){','  function altura(tramo,x,z,ini,fin){')
cambiar('ray.intersectObjects(rocas,false)','ray.intersectObjects(tramo,false)')
cambiar('   const crudo=Array.from({length:144},(_,i)=>{\n    const {x,z}=r.ruta.getPointAt(i/144),y=parcelaHeightAt(x,z)',[
 '   const puntos=Array.from({length:144},(_,i)=>r.ruta.getPointAt(i/144))',
 '   const tramo=tramoMuroES(rocas,puntos)',
 '   const crudo=puntos.map(({x,z})=>{',
 '    const y=parcelaHeightAt(x,z)'
].join('\n'))
cambiar('altura(x,z,y+.7,y+.27)','altura(tramo,x,z,y+.7,y+.27)')
cambiar(' const campo=new THREE.DataTexture(Uint8Array.from(mapa,u=>Math.min(255,Math.round(148*Math.sqrt(u)))),nx,nz,THREE.RedFormat)',[
 ' const niveles=new Uint8Array(mapa.length)',
 ' for(let i=0;i<mapa.length;i++)niveles[i]=Math.min(255,Math.round(148*Math.sqrt(mapa[i])))',
 ' const campo=new THREE.DataTexture(niveles,nx,nz,THREE.RedFormat)'
].join('\n'))


// Un enlace de obra sitúa al visitante en la parada real del recorrido.
// La ampliación sigue siendo una acción independiente sobre esa misma vista.
function buscarObraES(obras,valor){
 const ref=String(valor).trim().toLowerCase()
 return obras?.find(w=>w.code.toLowerCase()===ref||w.id.toLowerCase()===ref||w.catalogId?.toLowerCase()===ref)
}
function findPreferredSpaceForWork(query,hashSpace){
 const w=buscarObraES(ART,query)
 if(!w)return hashSpace||'gallery'
 const ref=idObra(w)
 // Una misma pieza puede estar en dos montajes. Respetar el elegido
 // únicamente si la sala contiene la referencia.
 const preferida={painting:'paintings',drawing:'drawings',mobile:'mobiles'}[w.kind]
 return [hashSpace,preferida,'organic','curvos','garden','gallery'].find(ala=>indices[ala]?.includes(ref))||'gallery'
}
function ajustarEncuadreES(){
 if(!obraEnSala||selected||!camera)return
 const w=obraEnSala,distancia=camera.position.distanceTo(w.center)
 const ancho=w.displayWidth||w.width||0,alto=w.displayHeight||w.height||0
 const altoVisible=isFlatArt(w)&&camera.aspect>=1 ? .53 : .61
 const tamano=Math.max(ancho/(.76*camera.aspect),alto/altoVisible)
 camera.fov=state.userZoomFov=THREE.MathUtils.clamp(2*Math.atan2(tamano,2*distancia)*180/Math.PI,34,86)
 camera.updateProjectionMatrix()
}
function soltarObraES(){
 if(!obraEnSala)return
 obraEnSala=null
 $('tourbar').classList.remove('en-obra')
 updateStopUI()
 state.userZoomFov=null
}
function seguirFrenteES(){
 if(!obraEnSala||selected)return false
 const parada=world.stops[currentStop]
 const direccion=anglesFor(camera.position,obraEnSala.center)
 if(parada?.work===obraEnSala.id&&!touring&&!cinematicActive&&visitMode==='mute'&&
    Math.hypot(camera.position.x-parada.pos[0],camera.position.z-parada.pos[2])<.24&&
    Math.abs(shortest(state.yaw,direccion.yaw))<.16&&Math.abs(state.pitch-direccion.pitch)<.16)return true
 soltarObraES()
 anotarPaso()
 notifyParentState()
 return false
}
function situarObraES(w){
 if(!w||!renderer||!world)return
 const parada=world.stops[w.indice]
 if(!parada||parada.entrada||parada.work!==w.id){focusAndInspectWork(w);return}
 const foco=document.activeElement
 const boton=$('tourbar').contains(foco)?foco:null
 if($('elegir-visita').open)$('elegir-visita').close()
 stopTour()
 pararPasos()
 leaveInspection(false)
 hideNearby()
 if(visitMode!=='mute')setVisitMode('mute')
 if(listaHistoria&&!leyendoHistoria)disolver()
 goStop(w.indice,true)
 obraEnSala=urlOriginWork=w
 state.keys.clear()
 state.roll=0
 applyAngles(camera.position,w.center)
 ajustarEncuadreES()
 if(!w.ai3dGroup?.children.length)w.cargarMini?.()
 if(w.isWallWork&&!detalleES.ahorro())w.object?.traverse(o=>o.material?.map?.mejorarES?.())
 $('tourbar').classList.add('en-obra')
 hideWalkHint()
 updateWorkNavCounters(w)
 syncWebNavigationLinks()
 anotarPaso()
 notifyParentState()
 boton?.focus({preventScroll:true})
 announce('Frente a '+w.title+' ('+w.code+').')
}
function sustituirTramoES(desde,hasta,nuevo){
 const inicio=fuente.indexOf(desde),fin=fuente.indexOf(hasta,inicio+1)
 if(inicio<0||fin<0)throw Error('Revisar el visor en '+desde)
 cambiar(fuente.slice(inicio,fin),nuevo+'\n')
}
sustituirTramoES('function findPreferredSpaceForWork(', 'function jumpToSeriesStop(', [
 'let obraEnSala=null,volverAObraES=null',
 "let avisarPrimerDibujoES=document.documentElement.classList.contains('preparando-obra')",
 buscarObraES,findPreferredSpaceForWork,ajustarEncuadreES,soltarObraES,seguirFrenteES,situarObraES
].join('\n'))
cambiar(" if(tourStepMode==='works'&&works[idx]){", [
 " if(obraEnSala&&!selected){",
 "  $('stop-number').textContent=obraEnSala.code+' · '+(isFlatArt(obraEnSala)?'Ampliar':'Girar en 3D')",
 "  $('stop-title').textContent=gestionObras.titulo(obraEnSala)",
 " }else if(tourStepMode==='works'&&works[idx]){"
].join('\n'))
cambiar(' flyToWork(targetW,{inspect:shouldInspect,instant:opts.instant});', [
 " if(!shouldInspect&&visitMode==='mute')situarObraES(targetW)",
 " else flyToWork(targetW,{inspect:shouldInspect,instant:opts.instant});"
].join('\n'))
cambiar("let requestedMode=elegirAlEntrar?'mute':(modoURL||'acompanada');",
 "let requestedMode=elegirAlEntrar||((obraParam||guardada?.frente)&&!animParam)?'mute':(modoURL||'acompanada');")
cambiar("  await switchSpace(initialSpace,{sala:", "  await switchSpace(initialSpace,{preserveEntered:!!obraParam,sala:")
cambiar("$('intro').hidden=false;if($('movement'))", "$('intro').hidden=keepEntered;if($('movement'))")
cambiar(" if(id!=='garden'||plan||preparados.has(worlds.garden))return",
 " if(document.documentElement.classList.contains('preparando-obra')||id!=='garden'||plan||preparados.has(worlds.garden))return")
// Esperar al dibujo real, incluso si la pestaña está en segundo plano al abrir.
cambiar('  if(renovar)c.ultimaSombra=ahora', [
 '  if(renovar)c.ultimaSombra=ahora',
 '  if(avisarPrimerDibujoES&&listaHistoria&&!enTransito){',
 '   avisarPrimerDibujoES=false',
 "   const ref=obraEnSala?.code.toLowerCase()",
 "   requestAnimationFrame(()=>dispatchEvent(new CustomEvent('sala-dibujada',{detail:ref})))",
 '  }'
].join('\n'))
sustituirTramoES('   const q=obraParam.trim().toLowerCase();', '   if(wObj){', '   const wObj=buscarObraES(world?.works,obraParam)')
sustituirTramoES('  const q=String(d.obra).trim().toLowerCase();', '  if(wObj){', '  const wObj=buscarObraES(world?.works,d.obra)')
sustituirTramoES('    }else if(innerWidth<=700){\n     focusAndInspectWork(wObj', '   }else if(animParam===', '    }else situarObraES(wObj);')
cambiar('   else focusAndInspectWork(wObj);','   else{avisarPrimerDibujoES=true;situarObraES(wObj)}')
cambiar(" if(d.space&&d.space!==activeSpace)await switchSpace", " if(!d.obra&&d.space&&d.space!==activeSpace)await switchSpace")
cambiar("  if(targetSp!==activeSpace)await switchSpace(targetSp,", "  if(targetSp!==activeSpace||world?.plan)await switchSpace(targetSp,")
cambiar("  if(pieza?.indice)goStop(pieza.indice,true)\n  if(pieza)focusAndInspectWork(pieza)", "  if(pieza)situarObraES(pieza)")
cambiar("  const wObj=world.works.find(w=>w.id===targetW.id||w.code===targetW.code)||targetW;\n  focusAndInspectWork(wObj);", [
 "  if(obraEnSala&&selected===targetW)leaveInspection()",
 "  else visitarCodigo(targetW)"
].join('\n'))
cambiar(' const directo=()=>{\n  const antes=camera.position.clone()', [
 " const directo=()=>{",
 "  const pieza=!caminar&&!s.entrada&&visitMode==='mute'&&world.works.find(w=>w.id===s.work)",
 "  if(pieza){situarObraES(pieza);return}",
 "  const antes=camera.position.clone()"
].join('\n'))
cambiar("alcance==='sala'?'Ver de cerca →'", "alcance==='sala'?'Ver en sala →'")
cambiar("String(selected?.code===a.code)", "String((selected||obraEnSala)?.code===a.code)")
cambiar("    else if(obj?.userData.work)focusAndInspectWork(obj.userData.work);", [
 "    else if(obj?.userData.work){",
 "     const pieza=obj.userData.work",
 "     if(pieza===obraEnSala||pieza===state.nearbyWork||visitMode!=='mute')focusAndInspectWork(pieza)",
 "     else situarObraES(pieza)",
 "    }"
].join('\n'))
cambiar(' state.proximityClock=0;\n if(activeSpace', ' state.proximityClock=0;\n if(seguirFrenteES())return\n if(activeSpace')
cambiar('function goStop(index,instant=false){if(!renderer)return;', 'function goStop(index,instant=false){if(!renderer)return;soltarObraES();')
cambiar('const token=++cambioActual;const zona=', 'soltarObraES();urlOriginWork=null;const token=++cambioActual;const zona=')
cambiar('reencuadrar(selected,width/height);','reencuadrar(selected,width/height);ajustarEncuadreES();')
cambiar('const activeW=selected||(', 'const activeW=selected||obraEnSala||(')
cambiar("    type:'museum-state',", "    type:'museum-state',\n    focused:Boolean(obraEnSala||selected),")
cambiar('if(false&&refWork&&refWork.catalogId){', 'if(refWork?.catalogId){')
cambiar("$('web-return-work').textContent=`← ${refWork.code}`;", "$('web-return-work').textContent='← Ficha';$('web-return-work').dataset.obra=refWork.code;")
cambiar("$('web-return-work').textContent='← Catálogo';", "$('web-return-work').textContent='← Catálogo';delete $('web-return-work').dataset.obra;")
cambiar('function urlActual(h){','function urlActual(h,s){')
cambiar("if(listaHistoria){u.searchParams.delete('obra');u.searchParams.delete('serie')}", [
 "if(listaHistoria){",
 "  if(s.frente)u.searchParams.set('obra',s.obra||s.frente)",
 "  else u.searchParams.delete('obra')",
 "  u.searchParams.delete('serie')",
 " }"
].join('\n'))
cambiar("](s,'',urlActual(h))","](s,'',urlActual(h,s))")
cambiar('paso:currentStop,obra:k,','paso:currentStop,obra:k,frente:obraEnSala?.code,')
// Tanto «Volver» como Atrás deben dejar la cámara ante la última obra ampliada.
cambiar('if(retroceder&&history.state?.entradaFicha){history.back()}',
 'if(retroceder&&history.state?.entradaFicha){volverAObraES=history.state.obra;history.back()}')
cambiar(' if(s?.museo!==2||!renderer||!world)return', [
 ' if(s?.museo!==2||!renderer||!world)return',
 ' const ultima=volverAObraES||selected?.code',
 ' volverAObraES=null',
 ' const nuevaObra=!s.obra&&s.frente&&s.ala===activeSpace&&ultima&&ultima!==s.frente&&buscarObraES(world.works,ultima)'
].join('\n'))
cambiar('  retomarPosicion(s)\n }catch(err){console.error(err)}\n finally{leyendoHistoria=false}', [
 '  if(nuevaObra)situarObraES(nuevaObra)',
 '  else retomarPosicion(s)',
 ' }catch(err){console.error(err)}',
 ' finally{leyendoHistoria=false}',
 ' if(nuevaObra)anotarPaso()'
].join('\n'))
cambiar(' const i=Math.min(world.stops.length-1,Math.max(0,s.paso||0))', [
 ' const frente=s.frente&&buscarObraES(world.works,s.frente)',
 ' if(frente)situarObraES(frente)',
 ' else soltarObraES()',
 ' const i=Math.min(world.stops.length-1,Math.max(0,s.paso||0))'
].join('\n'))

new (require('node:vm').Script)(fuente)
const js=zlib.gzipSync(Buffer.from(fuente),{level:9}).toString('base64')
fs.writeFileSync('dist/entradas/ligera/salas.js',paquete.replace(datos,js))
