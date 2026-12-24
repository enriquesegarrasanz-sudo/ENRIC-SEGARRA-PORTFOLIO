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

// Usar la posición del visitante. Mantener la foto como botón durante la
// marcha y abrir la obra cuando se detiene a mirarla. Cerrar inhibe la reapertura.
cambiar('if(!isEmbeddedView)return false','const conGuia=isPlayerMode()\n    if(!isEmbeddedView&&!conGuia)return false')
cambiar('if(isEmbeddedView)return\n  const isChar=nearest', 'if(isEmbeddedView||playerMode)return\n  const isChar=nearest')
cambiar("if(isEmbeddedView){\n  $('nearby-work').hidden=true;", "if(isEmbeddedView||playerMode){\n  $('nearby-work').hidden=true;")
cambiar("const limite=w.isWallWork?1.95:w.kind==='mobile'?2.35:2.08",
        "const limite=(w.isWallWork?1.95:w.kind==='mobile'?2.35:2.08)+(conGuia?.72:0)")
cambiar('const visible=frente>.72&&distancia<limite+.85','const visible=frente>(conGuia?.59:.72)&&distancia<limite+.85')
cambiar('recorrido<.16||!visible','(!conGuia&&recorrido<.16)||!visible')
cambiar('frente<.89||state.walkTarget','frente<(conGuia?.8:.89)||state.walkTarget')
cambiar('if(ahora-pausa<520)return false','if(ahora-pausa<(conGuia?900:520))return false')
cambiar("aviso.querySelector('img').src=f.fotos[0].mini", [
  "aviso.querySelector('img').src=f.fotos[0].mini",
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
new (require('node:vm').Script)(fuente)
const js=zlib.gzipSync(Buffer.from(fuente),{level:9}).toString('base64')
fs.writeFileSync('dist/entradas/ligera/salas.js',paquete.replace(datos,js))
