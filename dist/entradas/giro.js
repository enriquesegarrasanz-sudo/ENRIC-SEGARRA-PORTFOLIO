// Visor de portada. Comparte las mallas, los acabados y Three.js con el museo.
(() => {
  'use strict';
  const activos = new WeakMap();
  let motor;
  // Grados de motor/datos.js más las correcciones de estudio de la portada.
  // El visor puede abrir cualquiera de las 68 piezas sin descargar la sala.
  const frentes = {
    'esc-005':.26,'esc-006':31.24,'esc-007':-.5,'esc-008':2.8,'esc-009':3.49,
    'esc-010':3.27,'esc-011':.09,'esc-012':11.69,'esc-013':.66,'esc-014':10.6,
    'esc-015':-2.85,'esc-031':.07,'esc-032':-.19,'esc-033':-.12,'esc-034':.77,
    'esc-035':.2,'esc-036':.43,'esc-037':.01,'esc-038':.49,'esc-039':.51,
    'esc-040':.66,'esc-041':.52,'esc-042':-.36,'esc-043':.1,'esc-044':-.7,
    'esc-045':.23,'esc-053':.63,'esc-054':.17,'esc-055':.06,
    'mov-001':2.86,'mov-002':43.89,'mov-003':55.38,'mov-004':.16,'mov-005':.42,
    'mov-006':13.31,'mov-007':-14,'mov-009':29.27,'mov-010':-1.19,'mov-011':-1.84,
    'mov-012':151.55,'mov-013':-1.5,'mov-014':1.08,'mov-015':11.93,
    'mov-019':-.02,'mov-020':.63,'mov-021':.4
  };

  function liberar(raiz) {
    const recursos = new Set();
    raiz.traverse(o => {
      if (o.geometry) recursos.add(o.geometry);
      if (o.material) for (const m of [].concat(o.material)) {
        recursos.add(m);
        for (const v of Object.values(m)) if (v?.isTexture) recursos.add(v);
      }
    });
    for (const r of recursos) {
      if (r.isTexture) r.image?.close?.();
      r.dispose();
    }
  }

  function estudio(T, escena, renderer) {
    const principal = new T.DirectionalLight(0xfff0de, 2.1);
    const perfil = new T.DirectionalLight(0xe4efff, 1.95);
    principal.position.set(-2.3, 3.8, 3.2);
    perfil.position.set(1, 2, -3);
    escena.add(principal, perfil, new T.HemisphereLight(0xfffaf0, 0xe2dbd0, 1.32));
    // Paneles de luz para las superficies metálicas. El fondo permanece transparente.
    const sala = new T.Scene();
    sala.background = new T.Color(.21, .22, .23);
    for (const [x,y,z,w,h,p] of [[-3,1,1,3,5,2.3], [2,2,-2,2,4,1.55], [0,4,0,3,4,1.9],
      [-.85,.73,3.8,1.55,3.75,2.38], [1.84,.93,3,1.02,4,1.65], [.4,-1.34,2,4,1.1,.035]]) {
      const panel = new T.Mesh(new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(p,p,p) }));
      panel.position.set(x,y,z);
      panel.lookAt(0,0,0);
      sala.add(panel);
    }
    const generador = new T.PMREMGenerator(renderer);
    try {
      const entorno = generador.fromScene(sala, .036, .1, 30, {size: 128});
      escena.environment = entorno.texture;
      escena.environmentIntensity = .56;
      return entorno;
    } finally {
      generador.dispose();
      liberar(sala);
    }
  }

  function prepararObra(T, objeto, id) {
    const caja = new T.Box3(), piezas = [];
    objeto.updateMatrixWorld(true);
    objeto.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material;
      m.side = T.DoubleSide;
      if (m.map) m.map.anisotropy = 4;
      for (const mapa of [m.normalMap,m.roughnessMap]) if (mapa) mapa.anisotropy = 4;
      // Correcciones de material utilizadas en las vistas de estudio originales.
      if (id === 'esc-012' && !m.roughnessMap) { m.metalness = .42; m.roughness = .56; }
      if (['esc-009','esc-010','esc-013','esc-014'].includes(id)) {
        m.color.setRGB(.86,.82,.77); if (!m.roughnessMap) m.roughness = .57;
      }
      if (id === 'esc-008') m.color.setRGB(1.3,1.22,1.16);
      if (id === 'mov-002' && m.map && (m.userData.fotografia || !m.normalMap)) m.color.setRGB(2.07,1.92,1.83);
      if (m.name === 'muelle' && !m.roughnessMap) { m.metalness = .73; m.roughness = .38; m.color.setRGB(.24,.26,.27); }
      if (m.name === 'hilo') {
        m.transparent = true; m.opacity = .6; m.depthWrite = false;
        if (id === 'mov-007' || id === 'mov-008') return;
      }
      o.geometry.computeBoundingBox();
      caja.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
      piezas.push(o);
    });
    if (caja.isEmpty()) throw new Error('Obra sin geometría');
    const centro = caja.getCenter(new T.Vector3()), punto = new T.Vector3();
    // El cilindro de giro evita recortes y cambios de escala al pasar de frente a perfil.
    let radio2 = 0;
    for (const o of piezas) {
      const p = o.geometry.getAttribute('position');
      for (let i=0; i<p.count; i++) {
        punto.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).sub(centro);
        radio2 = Math.max(radio2, punto.x*punto.x + punto.z*punto.z);
      }
    }
    return {centro, altura: caja.max.y-caja.min.y, ancho: 2*Math.sqrt(radio2)};
  }

  window.montarGiro = function montarGiro(contenedor, id) {
    activos.get(contenedor)?.();
    contenedor.classList.remove('listo', 'fallo');
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:pan-y pinch-zoom;cursor:grab';
    const eventos = new AbortController(), opciones = {signal:eventos.signal};
    const reducir = matchMedia('(prefers-reduced-motion: reduce)');
    let cerrado = false, visible = true, gl, renderer, entorno, objeto, observador, visibilidad, fotograma;
    let automatico = !reducir.matches, puntero = null, x, angulo = 0, destino = 0;
    let dibujar = () => {};

    function parar() {
      if (cerrado) return;
      cerrado = true;
      activos.delete(contenedor);
      eventos.abort();
      cancelAnimationFrame(fotograma);
      observador?.disconnect();
      visibilidad?.disconnect();
      canvas.remove();
      contenedor.classList.remove('listo','fallo');
      if (objeto) liberar(objeto);
      entorno?.dispose();
      renderer?.dispose();
      if (gl && !gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    activos.set(contenedor, parar);
    function fallo(error) {
      if (cerrado) return;
      parar();
      contenedor.classList.add('fallo');
      contenedor.dispatchEvent(new Event('fallo3d'));
      console.warn('Visor 3D de ' + id, error);
    }
    contenedor.addEventListener('girar', e => {
      if (e.detail !== 1 && e.detail !== -1) return;
      automatico = false;
      destino += e.detail*Math.PI/6;
      dibujar();
    }, opciones);
    canvas.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      automatico = false;
      puntero = e.pointerId;
      x = e.clientX;
      canvas.setPointerCapture(puntero);
      canvas.style.cursor = 'grabbing';
    }, opciones);
    canvas.addEventListener('pointermove', e => {
      if (e.pointerId !== puntero) return;
      destino += (e.clientX-x)*Math.PI/Math.max(160,canvas.clientWidth*.66);
      x = e.clientX;
      dibujar();
    }, opciones);
    canvas.addEventListener('lostpointercapture', e => {
      if (e.pointerId !== puntero) return;
      puntero = null;
      canvas.style.cursor = 'grab';
    }, opciones);
    canvas.addEventListener('webglcontextlost', fallo, opciones);

    async function iniciar() {
      if (!/^(esc|mov)-\d{3}$/.test(id)) throw new Error('Referencia inválida');
      gl = canvas.getContext('webgl2', {alpha:true, antialias:true, powerPreference:'low-power'});
      if (!gl) throw new Error('WebGL 2 no está disponible');
      motor ??= window.baseES.motor().catch(e => { motor = null; throw e; });
      const [T] = await Promise.all([motor, window.baseES.script('formas/' + id + '.js')]);
      if (cerrado) return;
      objeto = await window.baseES.forma(T, id);
      if (cerrado) { liberar(objeto); return; }
      const {centro,altura,ancho} = prepararObra(T, objeto, id);
      renderer = new T.WebGLRenderer({canvas, context:gl, alpha:true, antialias:true});
      renderer.setClearColor(0,0);
      renderer.setPixelRatio(Math.min(2,window.devicePixelRatio || 1));
      renderer.toneMapping = T.NeutralToneMapping ?? T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.07;
      const escena = new T.Scene(), camara = new T.OrthographicCamera(-1,1,1,-1,.01,100);
      entorno = estudio(T, escena, renderer);
      escena.add(objeto);
      canvas.setAttribute('role','img');
      const titulo = window.coleccion?.find(obra => obra.ref === id)?.titulo || id;
      canvas.setAttribute('aria-label', titulo + '. Arrastra para girar la obra en 3D.');
      contenedor.append(canvas);
      const frente = (frentes[id] || 0)*Math.PI/180;
      const colgante = (id.startsWith('mov') && id !== 'mov-017') || id === 'esc-048' || id === 'esc-051';
      const elevacion = colgante ? -.026 : .125;
      let anterior = 0, tiempo = 0, anchoPrevio, altoPrevio, listo = false;
      function animar(t) {
        fotograma = 0;
        const w = contenedor.clientWidth, h = contenedor.clientHeight;
        if (!w || !h || cerrado) return;
        try {
          if (w !== anchoPrevio || h !== altoPrevio) {
            anchoPrevio = w; altoPrevio = h;
            renderer.setSize(w,h,false);
            const mitad = Math.max(altura,ancho*h/w)/(2*.85);
            camara.top = mitad; camara.bottom = -mitad;
            camara.right = mitad*w/h; camara.left = -camara.right;
            camara.updateProjectionMatrix();
          }
          const dt = Math.min(.05, (t-anterior)/1000);
          anterior = t;
          if (reducir.matches) automatico = false;
          if (automatico) {
            // Una oscilación corta conserva visible la cara principal de la obra.
            tiempo += dt;
            destino = .31*Math.sin(Math.min(1, tiempo/3.5)*Math.PI);
            if (tiempo >= 3.5) automatico = false;
          }
          angulo += (destino-angulo)*(reducir.matches ? 1 : 1-Math.exp(-22*dt));
          const azimut = frente-angulo;
          camara.position.set(Math.sin(azimut),Math.tan(elevacion),Math.cos(azimut))
            .multiplyScalar(5).add(centro);
          camara.lookAt(centro);
          renderer.render(escena,camara);
          if (!listo) {
            contenedor.classList.add('listo');
            contenedor.dispatchEvent(new Event('listo3d'));
            listo = true;
          }
          if (automatico || Math.abs(destino-angulo) > .0003) dibujar();
        } catch (e) { fallo(e); }
      }
      dibujar = () => {
        if (!cerrado && visible && !fotograma) fotograma = requestAnimationFrame(animar);
      };
      observador = new ResizeObserver(dibujar);
      observador.observe(contenedor);
      visibilidad = new IntersectionObserver(([entrada]) => {
        visible = entrada.isIntersecting;
        if (visible) dibujar();
      });
      visibilidad.observe(contenedor);
      dibujar();
    }
    iniciar().catch(fallo);
    return parar;
  };
})();
