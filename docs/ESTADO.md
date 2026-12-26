## 2026-12-26 — Giros de estudio

- En 35 esculturas y 33 móviles, la ficha conserva la fotografía y ofrece «Ver giro 360°». El MP4 se solicita al pulsar. La barra permite detener la reproducción en un ángulo y «Volver a las fotos» recupera la perspectiva seleccionada. La ampliación, la visita a sala y el modelo libre siguen disponibles. Las otras 149 obras conservan su presentación frontal.
- Las vueltas son reconstrucciones. Se usaron fotografías del archivo familiar y los modelos del museo. Las referencias ESC-006, ESC-009, ESC-010, ESC-012 y ESC-015 incorporan proyección fotográfica con gaussianas de superficie. El resto procede de las vueltas de exposición preparadas para el catálogo. Las caras no fotografiadas dependen del modelo. Las referencias en docs/procedencia-giros.json vinculan cada vídeo con su ficha y su material de partida.
- Probar en /#/obra/volumen-veta y /#/obra/suspension-rosa. Comprobar reproducción, pausa, desplazamiento con flechas y vuelta a la foto. En /#/obra/pintura-015122 debe conservarse el acceso a la sala sin botón de giro. Ejecutar npm run check, node scripts/build-seo.mjs --check y node scripts/preparar-publicacion.mjs --check, que comprueba la presencia de cada MP4.

## 2026-12-26 — Publicación de paso14

- La versión anterior del dominio corresponde a `a15ae96`. La nueva edición reúne las mejoras de las salas y del archivo. Cloudflare Pages sirve el contenido de `dist` desde la rama principal.
- Para verificar el despliegue, abrir `/#/obra/pintura-015122`, comprobar el marco y el color y entrar a la sala frente a PIN-014. El jardín debe mostrar sus cinco fotografías una sola vez.
- Si cambian las portadas, regenerar el índice con `python scripts/card-sizes.py`, ejecutar `node scripts/build-seo.mjs` y comprobar el paquete con `node scripts/preparar-publicacion.mjs --check`.

## 2026-12-26 — Presentación y primer fotograma, paso14

- Se revisaron las 217 obras y sus 438 vistas. El navegador cargó los 508 archivos distintos de imágenes y miniaturas. La hoja compartida `entradas/color-obra.css` identifica también las rutas con versión. Los ajustes de color y encuadre se aplican en pantalla.
- Para comprobar PIN-014, abrir `/#/obra/pintura-015122`, ampliar y pulsar «Ver en sala 3D». La entrada espera la señal `sala-dibujada` del motor. En Edge se conserva la ficha hasta ver el cuadro en la pared. En un enlace directo o sin transición entre documentos se usa una foto de la misma obra durante la carga.
- Desde el catálogo abierto sobre una visita, elegir una obra de otra sala. La fotografía debe cerrarse cuando esté dibujado el nuevo destino. Se probó el cambio entre pintura y dibujo y el acceso a MOV-022 desde el jardín, en escritorio y en móvil emulado. Falta la comprobación en un teléfono físico.
- Tras cambiar el motor, ejecutar `node scripts/ajustar-salas.cjs` desde la copia de taller. Para regenerar las páginas de entrada, ejecutar `node scripts/build-seo.mjs`.

## 2026-12-26 — Acceso directo a las obras, paso13

- Los enlaces con `?obra=` abren la visita a solas en la parada individual de la pieza. La elección de compañía sigue disponible al entrar por una sala. El visor respeta el montaje indicado si contiene la referencia y resuelve los enlaces antiguos con una sala incorrecta.
- Para comprobar el recorrido, abrir `/#/obra/pintura-015122`, pulsar «Ver en sala 3D» y ampliar PIN-014. Pasar a PIN-011 y cerrar la ampliación debe dejar la cámara frente a PIN-011. El botón «Ficha» debe abrir esa misma obra. En `/#/jardin`, las dos últimas fotos llevan a MOV-017 y MOV-022 en el jardín.
- En Edge local se verificaron los enlaces de las 217 obras y las 236 ubicaciones de las siete salas en escritorio y con pantalla táctil emulada de 390 × 844. Se comprobaron la referencia, la posición, la dirección de la cámara, la ficha de regreso y la ausencia de diálogos al llegar. Queda pendiente la comprobación en un teléfono físico.
- Regenerar el visor con `node scripts/ajustar-salas.cjs` desde la copia de taller y las páginas de entrada con `node scripts/build-seo.mjs`.

## 2026-12-26 — Movimiento y carga de las salas, paso12

- Enric camina a 1,80 m/s, solo o con Floki, frente a los 1,44 anteriores. Floki solo pasa de 1,86 a 2,25 m/s. La marcha rápida multiplica el paso por 1,4. En la visita guiada el ritmo máximo pasa de 1,85 a 2,08 m/s y los guías frenan al llegar. Se conserva la velocidad del espectador.
- La distancia recorrida regula el apoyo de los pies y las patas. Las dos versiones de los modelos comparten el cálculo de pesos entre salas. Cuando se abre la visita desde disco, un Worker clásico puede preparar las geometrías en Edge. Si el navegador no admite hilos auxiliares, el visor conserva el cálculo local.
- Para reproducir los cambios, ejecutar `node scripts/ajustar-salas.cjs` con las fuentes del museo disponibles. El importador `scripts/actualizar-museo.cjs` conserva la animación al renovar los modelos. La versión ligera se deriva con `scripts/guias-movil.py`.
- En Edge local se alternaron tres recorridos por versión y perfil sin ralentizar la CPU. Se midieron los intervalos entre fotogramas con los dos personajes desde cuatro metros antes de la puerta de la Galería Blanca hasta 750 ms después de entrar en el jardín. La mediana de la pausa máxima bajó de 1618 a 347 ms en escritorio (1400 × 840) y de 1583 a 299 ms con pantalla táctil emulada (390 × 844, densidad 2).
- Al repartir la preparación del jardín aumentó la mediana del número de pausas de más de 100 ms por recorrido, de 4 a 9 en escritorio y de 4 a 8 en móvil emulado. Sumando solo el tiempo de cada intervalo que excede de 33 ms, la mediana bajó de 2558 a 1717 ms y de 2411 a 1482 ms, respectivamente. En las pruebas de avance y giro dentro de la galería no hubo intervalos superiores a 40 ms. Queda por medir en móviles físicos.

## 2026-12-25 — Carga de personajes y jardín, paso11

- Regenerar las salas con `node scripts/ajustar-salas.cjs`. El archivo de personajes comparte las funciones de construcción con un Worker local. Cada hilo transfiere sus matrices una vez y se cierra al terminar. Las copias deformables de la ropa se liberan al retirar la sala. El modo espectador sigue sin solicitar los modelos.
- El jardín prepara la fauna con OffscreenCanvas o reparte los nueve dibujos entre fotogramas. En las tres rutas del muro se filtran los triángulos por tramo antes de medir la altura. La puerta prepara las variantes de iluminación, reparte la subida de texturas y limita el dibujo exterior al rectángulo proyectado del marco.
- En Edge local se compararon paso10 (17532c2) y paso11 en tres rondas alternadas por perfil, con la CPU ralentizada cuatro veces. Desde la elección de personajes hasta dos segundos después del cierre, la mediana de la pausa máxima entre fotogramas pasó de 1515 a 270 ms a 1400 × 840 y de 1035 a 98 ms a 390 × 844 táctil emulado. La mediana del tiempo hasta cerrar la elección pasó de 1430 a 918 ms y de 475 a 396 ms, respectivamente.
- Entre la Galería Blanca y el jardín, una pasada con los dos personajes registró 24 ms en ordenador y 29 ms en móvil emulado desde el inicio del cruce hasta colocar la cámara al otro lado. El recorrido completo desde cuatro metros duró unos 5,2 s en ambos casos. Los tiempos dependen del equipo y la carga. Siguen produciéndose pausas puntuales en la aproximación. Queda por probar en teléfonos y tabletas físicos.
- Se contrastaron los atributos de 85 mallas y las posiciones y normales de las piernas en 60 poses de cada versión, las nueve texturas de la fauna y 432 alturas de apoyo. No hubo diferencias en las muestras. En 14 encuadres de puertas, ningún píxel superó una diferencia acumulada de cuatro niveles RGB. En una vista frontal a 3,8 m se dibujó el 23 % del fondo del jardín.
- Pruebas de navegación en las seis galerías y el jardín desde la portada, cinco modos de visita, movimiento reducido, rotación, ahorro de datos, reintento de descarga, cancelación, acceso local desde disco, pérdida y recuperación de WebGL y apertura de PIN-014, PIN-060 y DIB-027.

## 2026-12-25 — Visita 3D y portada, paso10

- Regenerar el visor con `node scripts/ajustar-salas.cjs` desde la carpeta del proyecto. La animación de entrada usa una segunda cámara durante 8 s. Se puede omitir eligiendo un modo. Escape abre la visita sin guías. El ajuste de movimiento reducido omite el desplazamiento de cámara. Los enlaces a obras y recorridos concretos conservan su destino.
- Los modelos se cargan al pedir compañía. El paquete ligero se usa en pantallas táctiles o estrechas, con memoria declarada de hasta 4 GB, ahorro de datos o red 3G o inferior. En una visita directa sin guías se evita solicitar pareja.js (13 262 363 bytes) o pareja-movil.js (3 174 299 bytes). El ahorro de transferencia depende de la caché y de la compresión del servidor.
- Las mamparas de Pintura y Dibujo solo ocultan un grupo si la proyección de su caja completa cabe dentro de una misma mampara. Se restaura su visibilidad al terminar el dibujo. En Edge a 1250 × 800, desde [0, 1.6, 39] hacia [0, 1.7, 0], las llamadas de dibujo bajaron de 750 a 156 en Pintura y de 513 a 193 en Dibujo. En ocho posiciones por sala se comparó el mismo fotograma con y sin descarte. Ningún píxel superó una diferencia acumulada de cuatro niveles RGB.
- Se probaron en Edge las seis galerías, el jardín y el regreso desde la portada a 1440 px y con perfiles táctiles de 390 y 820 px, giro de pantalla, movimiento reducido, fallo y reintento de descarga, cambio a espectador durante la carga, apertura desde disco y acceso a PIN-014. Las pruebas táctiles son emuladas. Queda por medir en dispositivos físicos.

## 2026-12-24 — Definición del pavimento y versión paso9

- El acabado del suelo en `scripts/interiores.js` calcula por sala el tamaño de las losas de caliza y centra una pieza en el pasillo. El filtro trata los dos ejes de la junta por separado y atenúa el bisel y el contraste en perspectiva. La tarima tiene una junta más estrecha. Para regenerar el visor se ejecuta `node scripts/ajustar-salas.cjs`.
- En 15 encuadres de las seis salas a 950 × 594, los triángulos y las llamadas de dibujo coinciden con `a997742`. El cambio de suelo añade 648 bytes a `salas.js`. Las pruebas desde la portada en Edge a 1420 y 390 píxeles de ancho registraron una sola carga de cada textura, caliza y roble, desde la Galería Blanca hasta Pintura. En el recorrido táctil emulado también se comprobó el jardín y el regreso al interior.

## 2026-12-24 — Interiores de las seis galerías

- `node scripts/ajustar-salas.cjs` integra `scripts/interiores.js` en la visita web a partir del visor del taller. Los acabados conservan las coordenadas del atlas de luz de Blender, la planta de las salas y las zonas de paso. El roble y la caliza se reutilizan entre salas. La iluminación satinada se calcula a partir de las ventanas y los lucernarios, en la misma pasada de dibujo. En pantallas táctiles se simplifica la capa de barniz y se reducen las muestras de textura.
- El generador empaqueta además las tomas ARC-015122 y ARC-015202 para WebGL en disco. Solo se piden con `file:`. La prueba `node scripts/preparar-publicacion.mjs --check` comprueba su igualdad byte por byte con los WebP del archivo. Los enlaces y la precarga del visor usan `paso7`.
- En Edge, comparando con `6697dbb` a 950 × 594 píxeles, de día y sin guías, la vista de Pintura desde [2.7, 1.62, 36.69] hacia [-1.17, 1.94, 30] con campo vertical de 48° pasó de 127 200 a 73 280 triángulos y de 956 a 623 llamadas de dibujo. En el primer plano del banco de la Galería Blanca se pasó de 33 651 a 24 103 triángulos. Son medidas de esos encuadres.
- Se probó la apertura directa de `dist/entradas/ligera/Visita.html` y la selección de una pintura. Con pantalla táctil emulada de 390 × 844 se recorrieron los seis interiores, el jardín y el regreso a la Galería Blanca, incluidos los cambios de hora y de guía. Falta medir la fluidez en un teléfono físico.

## 2026-12-24 — Cruce de puertas en tercera persona

- Al pasar de una sala a otra, los dos guías conservan el paso y su posición relativa en el nuevo espacio. La cámara queda delante del fondo de la puerta exterior. Se ha probado la salida de la Galería Blanca al jardín con ambos personajes en pantalla vertical.

## 2026-12-24 — Paseo móvil, jardín y movimiento de Enric y Floki

- El móvil usa los mismos guías y articulaciones con mallas adaptadas. Ambos mezclan la postura de descanso y la marcha según la distancia recorrida. Floki conserva su lado al girar y evita cambios de dirección repentinos. El archivo conjunto de los dos personajes pasa de 13,3 a 3,2 MB antes de la compresión de red.
- El vestíbulo dibuja la zona visible del mural en móvil. Las salas asignan más resolución a las pantallas densas y la ajustan a la fluidez. Las fotos y los modelos de las obras conservan su detalle. El botón de la sala vecina deja libre el mando táctil.
- El jardín prepara la fauna y la luz durante la llegada. Las obras mantienen la foto mientras el navegador prepara el material 3D con compilación en paralelo si está disponible. Las salas interiores retrasan la carga de otro espacio en móvil hasta que el visitante se aproxima a la puerta o pide abrirla.
- Para regenerar los personajes desde el taller se ejecuta `node scripts/actualizar-museo.cjs --guias` y después `python scripts/guias-movil.py` con NumPy, SciPy y fast-simplification. El visor se genera con `node scripts/ajustar-salas.cjs`. Antes de publicar se ejecutan `npm run check` y `node scripts/preparar-publicacion.mjs --check`.

## 2026-12-24 — Retrato, entrada a la sala y encuadres de pintura

- El retrato horizontal de Enric con la talla abre la selección automática. Las cinco puertas y las flechas se simplifican. En la primera entrada al recorrido, la cámara presenta la sala durante seis segundos. La elección de Enric y Floki, solo Enric, solo Floki o espectador espera al visitante. Se mantienen los accesos directos a obras y el movimiento reducido.
- Se ajusta la nuca bajo el cuello de la camiseta en el vestíbulo, el paseo y las salas, y se sincroniza la sombra al caminar. La vista previa se amplía al acercarse con los personajes. En las paredes se deja libre el centro al mirar en primera persona.
- PIN-014 y PIN-060 vuelven a las fotografías completas ARC-015122 y ARC-015202, ya registradas en procedencia-imagenes.json. La web y el motor 3D compensan la luz y el contraste de cada toma en pantalla. El marco de PIN-014 sigue sus cuatro esquinas en las dos salas. PIN-060 conserva el disco completo. Los dibujos que compartían un recorte fijo se exponen con la hoja entera.
- La comprobación de publicación valida también la procedencia de las dos tomas, miniaturas y fichas. Para volver a generar los guías y el motor desde el taller se usan `node scripts/actualizar-museo.cjs --guias` y `node scripts/ajustar-salas.cjs`. Los ajustes de color de pantalla se conservan en `dist/entradas/color-obra.css` y en la función `luzDeArchivo` del segundo script.

## 2026-12-24 — Enric y Floki en las salas, obras y luz

- Se usan los dos modelos de taller con su animación de paseo en la entrada y las siete salas. Las 68 vistas rápidas conservan las texturas de color, relieve y rugosidad de 487 materiales. Los modelos HD siguen disponibles y se conservan las últimas láminas de estudio y los vídeos existentes.
- La portada deja la cabecera y la elección de sala sobre blanco. La bienvenida se estrena una vez por sesión con espacio para los iconos también en tableta y ofrece cuatro modos durante un máximo de ocho segundos. El pase automático incluye ocho obras y un solo retrato horizontal. DIB-027 muestra la hoja y la firma de la copia de catálogo.
- Al detenerse ante una obra en tercera persona se abre la ficha con fotografías y giro controlable. El botón Luz permite ajustar hora, focos, orientación y calidad. La vegetación interpuesta se retira de la vista del personaje en el jardín.
- Las pruebas incluyen las 217 referencias, los cuatro modos de visita, el detalle en móvil y escritorio, los focos y la carga HD de ESC-008. Para integrar futuras exportaciones, ejecutar desde la raíz scripts/actualizar-museo.cjs y scripts/ajustar-salas.cjs con la ruta del taller como argumento. Comprobar el resultado con scripts/preparar-publicacion.mjs --check.

## 2026-12-24 — Vestíbulo y museo en la web oficial

- Se integra la portada de cinco puertas con la bienvenida de Enric y Floki, la selección de ocho obras y dos retratos, las siete salas y la galería táctil adaptada a la conexión.
- Las 217 fichas conservan sus identificadores. Se enlazan las 68 reconstrucciones, el control de iluminación, las 25 vistas de estudio, el jardín, su fauna, los vídeos y los paisajes. Los modelos completos coinciden con la edición de texturas de f1f3034.
- Gestión, notas y rótulos residen en el navegador de cada visitante. El intercambio es manual mediante copias. Las fotografías del museo conservan sus referencias ARC. Se excluyen el taller, las copias privadas y los originales de trabajo.
- La preparación para GitHub Pages comprueba las rutas, el tamaño y los modelos antes de desplegar. Los enlaces de la galería anterior se mantienen mediante redirecciones. En los visores se requieren WebGL y un navegador moderno. El álbum fotográfico está disponible también sin WebGL.
- Cloudflare Pages sirve el dominio oficial desde dist. GitHub Pages prepara su propia carpeta. Los vídeos se han ajustado al límite de 25 MiB por recurso. Ambos destinos mantienen las mismas redirecciones de salas antiguas.
- Comprobadas las siete salas y las secciones del catálogo en Edge, con pruebas adicionales a 390 px de ancho para portada, galería, detalle, jardín, móviles y gestión.

## Obras en detalle en la web oficial

Las 35 esculturas y los 33 móviles con modelo incorporan el botón «Girar obra en 3D» en su ficha. El visor de dist/detalle-3d carga solo la pieza solicitada desde modelos-v4 del repositorio público, fijada al commit f1f3034. Se mantienen los enlaces a las salas y las fotografías originales. Para actualizar los modelos hay que publicar primero los GLB comprimidos y actualizar el identificador de versión en motor/escultura.js del visor.

## 2026-11-13 — Perfeccionamiento integral de la «Versión fotografía» en las 7 salas 3D y montaje real de `MOV-017` (`release 1341cfa6b2`)

- **183 recortes alfa regenerados con calados interiores y proporciones exactas (`dist/galeria-3d/assets/cut-*.webp`, `dist/galeria-3d/world.js`)**:
  - Segmentación de alta resolución (`BiRefNet` + limpieza de huecos internos y antihalo) protegiendo piezas blancas, metálicas y varillas finas, con sombras WebGL proyectadas según la silueta real (`MeshDepthMaterial`) y caché invalidada (`?v=26`, `v=20261113-v26`).
- **Fidelidad documental y espacial sin colisiones en Jardín y Museo (`dist/galeria-3d/world.js`)**:
  - `MOV-017` muestra su almendro real en V y su base de piedras (`ARC-014850`) asentados sobre el suelo sin cables añadidos ni solapamiento con elementos 3D en el Jardín, y sin hilo de techo en la Sala de Móviles; ramas anfitrionas y puntos de suspensión calibrados al milímetro para `MOV-016`, `MOV-018`, `MOV-019`, `MOV-022`, `MOV-032`, `MOV-033`, `ESC-048` y `ESC-051`.

## 2026-11-13 — Escenario 3D en vivo en portada, animática de guías, fidelidad 3D, recortes alfa y lagartijas animadas (`release 57b542be01`)

- **Museo 3D vivo desde el primer vistazo (`dist/app.js`, `dist/styles.css`, `dist/i18n.js`)**:
  - Portada (`#/`) y directorio `#/exposicion-3d` equipados con visor 3D interactivo ya cargado, selector directo de las 7 salas y de los 5 modos de visita, pausa accesible WCAG 2.2.2 y ahorro automático de GPU fuera de pantalla.
- **Puesta en escena 3D de bienvenida e inspección limpia (`dist/galeria-3d/`)**:
  - Escenario coreografiado en vivo con Enric y Floki para escoger acompañante (`#entry-companion-card.guide-stage-dock`), cero oclusión del personaje al inspeccionar obras (`PIN-016` y resto del catálogo), transiciones orbitales orgánicas y escalas museográficas equilibradas.
- **Fidelidad tridimensional respecto a fotografía real y Jardín de las Lagartijas vivo**:
  - Modelos 3D reconstruidos en Blender 5.2 y Python/Three.js (`MOV-005`/`green`, `MOV-006`, `MOV-014`, `MOV-017`, `MOV-020`, `MOV-021`, `MOV-029`, `MOV-031`, `MOV-032`, `ESC-050`, `ESC-051` y 11 esculturas/relieves `.glb`), recortes alfa sin recuadros blancos en Modo Fotografía para todas las piezas del jardín y 22 lagartijas animadas recorriendo caminos, rocas y bancales.

## 2026-11-12 — Perfeccionamiento táctil, adaptativo y de memoria GPU de la Galería Virtual 3D (`release 8b837e6795`)

- **Experiencia móvil y tablet de precisión museográfica (`dist/galeria-3d/`)**:
  - Controles táctiles verificados a `>= 44×44 px` (`pointer: coarse`), reflujo limpio desde `320×568 px` hasta iPad vertical (`820×1180`) y apaisado (`1180×820`), y diseño específico para móvil apaisado (`844×390`) sin colisiones entre joystick, barra de recorrido y paneles laterales.
  - Ficha inferior plegable en móvil/tablet vertical, tarjeta de obra cercana descartable, encuadre 3D calculado sobre el área libre real de pantalla, desplazamiento con un dedo en obra plana, lupa multitáctil (`1×–4,5×`) en fotografía original, modo inmersivo compatible con iPhone Safari y raycast táctil tolerante para móviles de alambre fino.
  - Gestión activa de VRAM (`disposeWorld` + caché LRU de 2 salas en dispositivos táctiles y cartelas optimizadas a `512×128`) comprobada recorriendo 6 salas consecutivas en Chromium Edge móvil sin pérdida de contexto WebGL ni errores de consola, más actualización táctil de `personajes-3d.html`.

## 2026-11-11 — Rediseño minimalista y mobile-first de la web y de las 7 Salas 3D

- **Experiencia minimalista, sintética y pensada para móvil (~80 % de visitas)**:
  - Cabecera compacta de una sola fila (`56 px` en móvil con auto-ocultación al bajar y `68 px` en escritorio), selector de idioma abreviado y navegación táctil despejada (`>= 44×44 px`).
  - Eliminados los iframes 3D incrustados, los bloques informativos redundantes, las píldoras verdes repetidas en tarjetas y todos los emojis de interfaz.
  - Portada con los 8 apartados esenciales en cuadrícula de 2 columnas en móvil y una franja sutil de acceso a `Salas 3D`; cada disciplina e índice de serie incorpora un único acceso limpio en línea a su sala virtual correspondiente.
  - Fichas de obra (`#/obra/<id>`), directorio `#/exposicion-3d` (`Salas 3D`) y visor de ampliación (`Presentación`) simplificados manteniendo intactos los 217 registros, referencias `ARC`, exposiciones vinculadas, páginas SEO estáticas y traducciones en 6 idiomas (`ES, CA, EN, FR, ZH, JA`).
- **Visor 3D depurado (`dist/galeria-3d/`, release `897a2cdc2c`)**:
  - Más del `90 %` del lienzo libre en móvil y escritorio, retorno directo a la ficha de procedencia (`← MOV-001` / `← Catálogo`), cajón único de `Ajustes` (visita, luz, sonido) y barra inferior mínima de paseo guiado.

## 2026-11-11 — Unificación bidireccional Exposiciones ↔ Museo Virtual 3D y revisión integral 360° sin erratas

- **Navegación unificada Exposiciones ↔ 7 Salas Virtuales 3D ↔ Series y 217 Fichas**:
  - Cada exposición documental (`Palacio Colomina`, `Caixa Castelló`, `Sala d’Exposicions de les Belles Arts`, `Quatre`, `Sant Jordi i el drac · Estivella`, `Dragonians Cinc · Casa del Libro` y `Signo de Agua`) enlaza directamente con sus salas virtuales 3D, su Animática 3D y sus series del catálogo, tanto desde `#/exposiciones` (incluyendo la nueva pestaña `Salas virtuales 3D`) como desde cada página `#/archivo/<id>`.
  - A la inversa, cada tarjeta de `#/exposicion-3d`, cada ficha de obra `#/obra/<id>` y las 7 salas de `dist/galeria-3d/` enlazan con sus exposiciones históricas y series correspondientes.
- **Calidad visual 360° en las 7 salas virtuales (`dist/galeria-3d/`, release `211a84a90a`)**:
  - Modelos GLB de escultura regenerados sin restos de fondo blanco ni estiramientos laterales, relieves murales nítidos sin capas fantasma, `ESC-054` fiel a su aro y cilindro de madera, móviles orientados de frente desde el primer fotograma y vistas despejadas en el Jardín de las Lagartijas.
- **Cero erratas y coherencia documental (`scripts/build-seo.mjs`, `dist/app.js`, `dist/i18n.js`)**:
  - Metadatos SEO, páginas estáticas, `llms.txt` y traducciones (ES, CA, EN, FR, ZH, JA) alineados con las 217 fichas verificadas (76 pinturas en 8 series, 55 esculturas, 53 dibujos, 33 móviles), 6 capítulos biográficos y 7 espacios virtuales 3D.

## 2026-11-01 — Publicación unificada en `main`, Museo 3D integrado y posicionamiento SEO orgánico

- Integrada la versión completa del Museo y Espacios 3D en `dist/galeria-3d/` y el visor 3D del Jardín de las Lagartijas en `#/jardin`.
- Generadas 9 páginas HTML estáticas con contenido semántico pre-renderizado, datos estructurados `Schema.org` JSON-LD (`VisualArtist`, `VisualArtwork`, `CollectionPage`, `Place`), `sitemap.xml` con imágenes para Google Images y `llms.txt`.
- Todos los cambios de `revision-series-20261014` y las mejoras 3D/SEO quedan sincronizados en `main` para su despliegue automático en GitHub Pages (`https://enricsegarraigaribo.com/`).

## 2026-10-26 — Rediseño de la presentación en portada y recorrido curatorial de apartados

- Presentación superior centrada en portada conservando su disposición original y proporción `3:2` (`width: min(100%, 960px)`), con carrusel automático continuo (`3.4s`).
- Directorio de apartados (`.home-directory`) con diseño minimalista, elegante y compacto en 4 columnas (2 filas de 4 apartados), reduciendo el espacio ocupado y mostrando una única obra representativa en formato `3:2` por sección (`01` a `08`), sin bandas grises ni recortes.

## 2026-10-26 — Aislamiento de apartados y eliminación de navegación cruzada

- Eliminada la barra de pestañas («Toda la obra», «Móviles», «Escultura», «Pintura», «Dibujo») en el interior de los apartados de disciplina, de forma que cada sección muestra única y exclusivamente sus obras sin dirigir al resto de apartados ni a la vista combinada.
- Redirección automática de la ruta general `#/obra` hacia `#/obra/moviles`.
- En el filtro desplegable de familias de cada disciplina, la opción neutra pasa a ser «Todas las series» con sus correspondientes traducciones internacionales.

## 2026-10-26 — Apartado independiente para Exposiciones y nueva página dedicada

- Menú de navegación principal actualizado con un apartado propio para «Exposiciones» (`#/exposiciones`), separándolo de Trayectoria y contacto.
- Página dedicada de Exposiciones con presentación visual limpia en cuadrícula de tarjetas (formato de álbumes con fotografía destacada, categoría, título y número de fotos) y opción de vista ampliada con textos descriptivos.
- Filtros por tipología de exposición (Todas, Obra propia, Muestras colectivas y Archivo de sala) y búsqueda contextual.
- En «Trayectoria y contacto» (`#/trayectoria-contacto`), se elimina el bloque redundante de exposiciones, manteniendo el foco en el artista, su trayectoria y las vías de contacto, con enlace directo desde los principios de búsqueda.
- Estado activo del menú sincronizado: al acceder a `#/exposiciones` o a cualquiera de los álbumes de salas o muestras, el indicador de página activa se asigna exclusivamente a «Exposiciones».
- Tarjeta de acceso a «Exposiciones» añadida al directorio principal de la portada.

## 2026-10-14 — Revisión visual de series y conjuntos

Revisión de las 221 imágenes principales del catálogo: 80 pinturas, 55 esculturas, 53 dibujos y 33 móviles. Se compararon además las 123 imágenes de las galerías de escultura con varias vistas y 23 fotografías de origen de pinturas dudosas. Las hojas de contacto y fotografías de trabajo se conservan fuera del repositorio público. No se afirma haber revisado todo el fondo familiar.

- Pintura: nueve grupos accesibles desde el directorio. Correcciones de motivos: PIN-064 a Gatos; PIN-039 y PIN-078 a Tauromaquia; PIN-079 a Relatos e iconografía; PIN-080 y PIN-038 a Rostros y personajes. Las composiciones tipográficas tienen su propio conjunto Letras y signos.
- Escultura: siete conjuntos distinguen planos curvos, formas orgánicas, relieves recortados, relieves de textura, ensamblajes murales, estructuras ensambladas e intervenciones exteriores. No se presentan como series oficiales del artista.
- ARC-008829 se traslada de ESC-041 (pareja de espirales) a ESC-055 (estructura de tres ejes y ruedas dentadas). La configuración con abertura de ESC-046 se identifica como variante sin crear una obra nueva.
- Móviles: una única serie. Dibujo: conjuntos por lenguaje visual, sin la división previa basada en carpetas de origen.
- Eliminada la generación mecánica de títulos poéticos. Se conservan descripciones visuales y se indica que los títulos originales, fechas y técnicas requieren documentación.
- Los índices muestran los grupos completos, con portadas pertenecientes a cada conjunto. Se conservan las 221 fichas, sus referencias y enlaces; las obras relacionadas pertenecen a la misma disciplina y grupo.

Registro de criterios y dudas por ficha: [REVISION-SERIES-20261014.json](REVISION-SERIES-20261014.json). Los conjuntos nuevos son una organización visual editorial. La pertenencia histórica de algunas piezas a las series debe confirmarla el artista; las dudas quedan registradas sin atribuciones nuevas.

Validación: catálogo, archivo visual y comprobación de cobertura/portadas correctos. Edge: 96 combinaciones de página y ancho (320, 390, 768 y 1440 px), nueve fichas con ampliación/cierre y cambio de perspectiva, búsqueda, alias de Arcas, vista de recorrido e idiomas. Sin errores JavaScript ni desbordamiento horizontal. Capturas de pintura y escultura revisadas. Se mantienen los recursos existentes; no se añaden servicios externos ni archivos privados al sitio.

Respaldo previo: rama `backup/antes-revision-series-20261014` en `e5c83e6` y `../COPIAS_SEGURIDAD_WEB/clasificacion-antes-revision-20261014.zip`, además de las copias completas de la entrega anterior. Rama de trabajo: `revision-series-20261014`. Publicación autorizada mediante GitHub Pages desde `main`.

## 2026-10-14 — Reorganización según indicaciones del artista

- Menú de seis apartados: Inicio; Escultura y móviles; Jardín de las Lagartijas; Pintura y dibujo; Arte infantil; Trayectoria y contacto.
- Móviles presentados como una serie común, sin divisiones por lugar de exposición. Se conservan fichas, referencias y clasificación interna para trazabilidad.
- Jardín de las Lagartijas / Jardí de les Sargantanes: archivo existente de árboles, entorno y móviles, reunido sin duplicados de contenido, con carga progresiva y ampliación. El texto distingue el terreno rústico del jardín de casa, a aproximadamente un kilómetro. No se atribuye una localización individual no documentada a cada fotografía.
- Entradas visuales a Tauromaquia, Gatos y Arcas de Noé, usando las agrupaciones previamente documentadas del catálogo. Resto de pintura y dibujo accesible.
- Exposiciones educativas dentro de Arte infantil. Separación del bloque infantil de Bellas Artes del archivo de obra propia/colectiva, conservando fotografías y enlaces antiguos.
- Trayectoria, exposiciones y contacto reunidos. Correo y teléfono facilitados por el usuario, con enlaces de correo y llamada.
- Presentación y nombre fuera del carrusel: nunca cubren la fotografía. Ajustes de móvil/tableta y tarjetas infantiles.
- Recuperados enlaces internos de memoria y archivo visual que antes devolvían página no encontrada. Traducción de los nuevos títulos y textos principales.

Validación: catálogo completo y archivo visual correctos; sintaxis y diferencias sin errores. Navegador Edge: 85 combinaciones de página y ancho (320, 390, 768, 1024 y 1440 px), sin desbordamientos ni errores JavaScript. Comprobados menú móvil, carga progresiva, ampliación/cierre de imagen, correo/teléfono y navegación en catalán. Capturas revisadas en la carpeta local de revisión. No se ha probado en los dispositivos antiguos físicos del artista.

Publicación mediante el flujo de GitHub Pages al incorporar la entrega a `main`.

Copias previas: `../COPIAS_SEGURIDAD_WEB/web-antes-reorganizacion-20261014.zip` y `../COPIAS_SEGURIDAD_WEB/antes-reorganizacion-20261014.bundle`. Base: `2015959` (coincidía con origin/main al iniciar).
Los audios y transcripciones se mantienen fuera del repositorio público, en la carpeta local de revisión.

# Estado de la versión 0.4.0

## Visibilidad en buscadores · 23 de septiembre de 2026

- La publicación pública permite indexación por buscadores. Se incorpora URL canónica, metadatos de presentación, `robots.txt` y `sitemap.xml` para el dominio `enricsegarraigaribo.com`.
- La siguiente acción externa es verificar el dominio en Google Search Console y enviar el sitemap; ambas tareas son gratuitas.
## Portada · fuentes directas y blanco neutro · 18 de septiembre de 2026

- El carrusel utiliza nueve versiones nuevas de presentación, cada una obtenida directamente de su fotografía de origen y sin volver a procesar una imagen ya generada. La procedencia específica de esta selección queda en `procedencia-portada-carrusel-v3.json`.
- Las nueve entradas comparten fondo de estudio blanco neutro `#F8F8F7`, formato 3:2 y composición de obra completa. La portada conserva el avance automático y un único control de siguiente, de presencia mínima.

## Portada · carrusel de obra · 18 de septiembre de 2026

- La portada muestra el retrato y ocho obras únicas de la selección facilitada, con formato 16:9 en escritorio y fondo de galería coherente. Las piezas se mantienen completas y centradas; las repeticiones de la estructura de alambre y del dibujo azul-verde no se incorporan.
- El recorrido se reproduce en bucle y puede controlarse con teclado o botones. Se pausa ante interacción y no avanza automáticamente cuando el sistema solicita reducir el movimiento.
- Las versiones derivadas se registran en `procedencia-imagenes.json`; los originales siguen intactos.
- La identidad pública se presenta como «ENRIC SEGARRA I GARIBO», también en la sección Artista y en las autorías visibles.

## Fichas de obra · edición de sala · 18 de septiembre de 2026

- Las fichas públicas se han simplificado a título, descripción visual y autor.
- Los códigos, familias, recuentos de imágenes, notas de identificación y avisos documentales se mantienen internamente, pero ya no se muestran al leer una obra.

## Escultura · ampliación de vistas secundarias · 18 de septiembre de 2026

- Se incorporan 89 vistas secundarias de presentación y sus miniaturas en 34 fichas de escultura. La ficha conserva tanto sus referencias ARC como la procedencia de cada versión; los originales no se reemplazan.
- Dos galerías de móviles incorporan sus versiones de presentación con fondo neutro, siempre vinculadas a sus referencias de archivo.
- La comprobación de publicación confirma que el catálogo apunta a recursos públicos existentes y que el material privado de revisión permanece excluido de Git.

## Móviles · selección de vistas · 18 de septiembre de 2026

- MOV-024 y MOV-026 muestran dos perspectivas: la presentación de estudio como imagen principal y una única instalación en vegetación. Las variantes adicionales se retiran de las fichas públicas, sin alterar los originales ni sus referencias archivísticas.

## Navegación de familias de escultura · 18 de septiembre de 2026

- Las tarjetas de familias conservan el filtro en la URL y desplazan la vista hasta las obras filtradas después de renderizar la selección.

17 de septiembre de 2026.

## Ajuste visual · 18 de septiembre de 2026

- El álbum «Quatre» abre ahora con la vista de sala `ARC-009286`, indicada para la exposición; se ha retirado la fotografía vertical anterior de la galería.

- Las siete vistas de «Forma articulada dentro de un círculo» (ESC-054) comparten ahora luz, balance de color y fondo de exposición blanco cálido. Se ha mantenido la pátina y la peana como rasgos materiales de la obra.
- La portada se presenta bajo el nombre «Segarra y Garibo» con un único retrato horizontal de Enric Segarra junto a una escultura de madera, mostrado a gran formato. Se ha depurado únicamente el contorno de la figura de madera y extendido lateralmente el fondo de estudio; por ahora no incluye textos ni carrusel.
- MOV-012 («Curvas de tubo corrugado») utiliza como portada la segunda fotografía de su galería, manteniendo las tres vistas y sus referencias.
- El índice de Arte infantil se presenta como un mosaico de cinco accesos, con fotografías horizontales y la misma jerarquía editorial del índice de Exposiciones. La imagen inicial es ahora una composición colectiva; «Textos y propuestas» se muestra como «Ideas para crear», sin retirar los documentos vinculados.
- Rehechas las fotografías de catálogo de dibujo que presentaban cortes demasiado ajustados. Las nuevas versiones muestran la hoja o el marco completos, respetan las piezas verticales y corrigen la iluminación de forma global, sin alterar los trazos, firmas ni originales.
- El índice de Arte infantil presenta sus cinco apartados mediante bloques con imágenes horizontales grandes, contadores y llamadas a explorar.
- «Textos y propuestas» muestra una imagen de referencia por lectura antes de entrar al documento, reduciendo la dependencia del texto para orientarse.
- Se mantienen IDs, galerías, autorías, referencias y enlaces existentes.

## Entregado

- La web adopta «SEGARRA Y GARIBO» como nombre artístico público en su portada, navegación, créditos, perfil y metadatos. Las referencias archivísticas con la denominación histórica se mantienen para preservar su procedencia.

- Completada la normalización de las vistas secundarias seleccionadas de Escultura, conservando referencias ARC, proporciones y originales. Las fotografías en contexto de ESC-047 a ESC-052 permanecen documentales.
- ESC-043 («Flores de engranajes») ya presenta sus cuatro vistas con el mismo fondo blanco cálido-neutro y una luz editorial coherente. Las tres vistas secundarias mantienen sus dimensiones y encuadres originales, se incorporan con nuevas referencias de activo y conservan intactas las fotografías ARC de partida.
- Índice de exposiciones rediseñado como recorrido horizontal, con acceso a las vistas completas de sala, lugar y fecha cuando constan. La presentación de los dibujos se unifica y se incorporan los recursos de la Sala d’Exposicions de les Belles Arts, conservando sus contextos documentales.
- Tratamiento de galería aplicado a 49 portadas de Escultura: fondo blanco neutro, luz difusa, formato 1536 × 1024, miniaturas 768 × 512 y grano fotográfico fino. Las instalaciones ESC-047 a ESC-052 mantienen las fotografías originales en naturaleza; no se altera ese contexto.
- Revisadas de nuevo las 80 fichas de pintura, con 80 imágenes principales y 80 miniaturas de segunda versión. Once fotografías se orientan manualmente según rostros, animales, signos y firmas. El recorte se rehace con criterio conservador: no simplifica ni reconstruye contornos y conserva cualquier píxel dudoso de la fotografía original. Los soportes rectangulares y circulares se delimitan solo por su borde físico exterior; las piezas irregulares mantienen su silueta real. La IA se limita al fondo maestro vacío. Originales y primera versión quedan conservados.
- Álbum «Escultura · Palacio Colomina» renovado con siete versiones fotográficas profesionales, nuevos encuadres editoriales y miniaturas. Se preservan los archivos ARC originales y queda registrada cada transformación; la escultura negra de alambre se muestra completa.
- Restauradas las 16 fotografías del álbum «Evolución 1984–2004» mediante un revelado no generativo y reproducible: iluminación y color equilibrados, sombras recuperadas, ruido reducido, ampliación proporcional y grano fino. No se reconstruyen ni alteran las obras fotografiadas.
- Tratamiento fotográfico expositivo aplicado a MOV-001 a MOV-013, con galerías ampliadas y nuevas miniaturas. Los originales y las versiones previas permanecen conservados y trazables.
- Completada la presentación expositiva de MOV-014 a MOV-033. Además, MOV-016 a MOV-019 y MOV-022 a MOV-033 incorporan una segunda vista de naturaleza de acabado editorial: la ficha abre con la obra en presentación de galería y continúa con la instalación en árbol o jardín, sin elementos domésticos que distraigan de la pieza.
- Retirado el apartado «Proceso y entorno» de la navegación, la portada, la trayectoria y el archivo público. Sus agrupaciones editoriales se conservan en los datos de trabajo, sin mostrarse en la web.
- Portada con una introducción más clara al artista y tres recorridos equilibrados. Cabecera horizontal sobre blanco, menú móvil y fotografías completas.
- 221 fichas: 33 móviles, 55 esculturas, 80 pinturas y 53 dibujos. Son 39 fichas más; se conservan las referencias anteriores y se reúnen las distintas perspectivas.
- 31 álbumes: la Sala d’Exposicions de les Belles Arts reúne contextos anteriores sin perder sus atribuciones. Fondo Naturaleza Móviles completo en sus 237 fotografías revisadas.
- Archivo visual general con 1.226 registros versionados y 147 fotografías adicionales en la revisión privada local: 1.373 imágenes disponibles localmente. Filtros de ámbito, disciplina y colección, búsqueda, ampliación y enlaces a todos los contextos.
- Arte infantil con un directorio visual de obras, talleres, formación docente, exposiciones y textos; cinco colecciones de obras, cuatro álbumes de talleres, tres de formación y ocho de exposiciones. Las exposiciones de participantes adultos se distinguen de las infantiles.
- Exposiciones clasificadas entre obra propia, colectivas, arte infantil y formación docente, con búsqueda por nombre, lugar o fecha.
- La sección de obras infantiles se recorre ahora por cinco salas temáticas; sus imágenes mantienen la proporción completa para no perder las piezas verticales.
- Trayectoria de 16 entradas: imagen fija a la izquierda y lista a la derecha, cambio por desplazamiento o enfoque, búsqueda de etapas/años, controles de anterior/siguiente y acceso al detalle. Los siete capítulos conservan sus enlaces y cuentan con navegación interna.
- Eliminadas las apariciones de tarjetas con desplazamiento. Sustitución de imágenes sin dejar el panel vacío durante la carga.

## Documentación y límites

La revisión está explicada en [REVISION-0.4.0.md](REVISION-0.4.0.md). Se revisaron 28 hojas de contacto con 884 entradas, con solapamientos entre fondos y revisiones anteriores, además de comparaciones de fichas y documentos. No se afirma haber revisado individualmente todo el fondo de 15.266 archivos.

Los nombres de obras y las familias siguen siendo descripciones editoriales provisionales. Las fechas se publican cuando hay documentación, indicando si proceden del título de una carpeta. Continúan pendientes técnicas, medidas, títulos originales, algunas autorías y datos de contacto. La serie astrológica permanece en reserva. No se han modificado los originales.

Las imágenes de participantes añadidas se mantienen en dist/review y dist/local-gallery.json, fuera de Git, con procedencia privada. El repositorio público contiene únicamente los recursos seleccionados para ese ámbito. La web se publica mediante GitHub Pages, exclusivamente desde `dist/`.

La edición y mejora individual incluye 49 portadas de Escultura, las 80 imágenes principales y 80 miniaturas revisadas de pintura, las 33 portadas expositivas de Móviles, 16 segundas vistas orgánicas de naturaleza de Móviles y las 16 vistas históricas de «Evolución 1984–2004». Las instalaciones de Escultura fotografiadas en naturaleza conservan su contexto original. El resto de vistas y categorías continúa pendiente para fases posteriores.

## Comprobaciones

npm run check valida las fichas, agrupaciones, recursos, procedencias, autorías educativas y enlaces, además del archivo visual: copias exactas, páginas PDF distintas, filtros combinados en un mismo contexto y búsqueda sin tildes. Sintaxis comprobada.

En navegador se verificaron la portada, acceso a exposición, filtros y carga progresiva de imágenes, visor con flechas y Escape, menú móvil y recorridos a 320 píxeles sin desbordamiento. Se revisaron también escritorio y 390 píxeles.

## Guardado

Rama de corrección: fix/pintura-fidelidad, creada sobre la versión pública anterior. Conserva intactos los originales y la primera versión de estudio. Esta entrega se guarda en Git; los archivos de revisión y fotografías privadas continúan fuera del repositorio público.

### Idiomas

- La web permite cambiar entre castellano, catalán, inglés, francés, chino simplificado y japonés desde el selector de la cabecera.
- La preferencia se conserva en el navegador y la interfaz se actualiza al volver a cargar la página.
- Los nombres descriptivos y textos de archivo que todavía no tienen traducción editorial conservan su redacción original para no alterar la identificación documental.
