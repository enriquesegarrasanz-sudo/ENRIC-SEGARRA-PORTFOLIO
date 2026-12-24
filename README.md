## Edición web del 24 de diciembre de 2026

La portada abre el vestíbulo de cinco puertas. «Salas 3D» muestra las siete galerías. El menú enlaza a las secciones del archivo, los modelos con luz regulable, las vistas de estudio, el jardín y el paseo. En conexiones lentas se puede activar la bienvenida desde el selector de compañía.

La visita usa `dist/entradas/ligera/Visita.html`. La gestión de `Gestionar.html` es local al navegador y dispone de exportación e importación. Los cambios personales no se publican en el catálogo.

Para validar, ejecutar `npm run check` y `node scripts/preparar-publicacion.mjs --check` después de incorporar los recursos al índice de Git. Cloudflare Pages publica el dominio oficial desde `dist`. La publicación de GitHub Pages en main prepara una carpeta nueva en `.local/publicacion` con los WebP del archivo, las salas actuales y redirecciones de las rutas anteriores. Los modelos detallados y la descarga en dos partes del jardín se sirven bajo demanda desde versiones fijas del repositorio. La edición para uso sin conexión se mantiene por separado.

# SEGARRA Y GARIBO — Obra y memoria

Portfolio, catálogo visual y memoria artística. Reorganizado el 14 de octubre de 2026 según las indicaciones del artista.

El menú reúne Inicio, Móviles, Escultura, Jardín de las Lagartijas, Pintura, Dibujo, Arte infantil, Exposiciones y Trayectoria y contacto.

## Qué contiene

- Inicio con acceso directo a obra, arte infantil, exposiciones, archivo visual, artista y contacto.
- Obra: 217 fichas, cuatro disciplinas, familias, búsqueda, cuadrícula, recorrido vertical y galerías por pieza.
- Arte infantil: proyecto, obras infantiles, talleres, formación docente, exposiciones y textos.
- Exposiciones reunidas en un apartado propio.
- Trayectoria: siete capítulos visuales con navegación entre imágenes y documentos. El archivo reúne 32 álbumes.
- Artista y contacto pendiente de completar con datos profesionales aprobados.
- Ampliación de imágenes, navegación móvil y enlaces entre obras, álbumes y contextos.

Las imágenes son copias ligeras de revisión, sin retoque creativo. Los nombres de piezas son descripciones provisionales, no títulos inventados. La cronología y las fichas se ampliarán con datos contrastados.

## Abrir la web

Requiere Node.js 22 o posterior. No necesita instalar paquetes.

```sh
npm run dev
```

Abrir `http://127.0.0.1:4173`. Para parar, usar Ctrl+C en esa terminal. El servidor sirve exclusivamente `dist/` y escucha solo en el equipo local.

También puede alojarse `dist/` en un servidor de archivos estáticos. La navegación usa fragmentos (`#/obra`, `#/exposiciones`, `#/imagenes`), por lo que no requiere reglas especiales de redirección. La publicación permite la indexación de las páginas de catálogo.

## Dónde cambiar cada cosa

| Archivo | Contenido |
|---|---|
| `dist/content.js` | Identidad, contacto, capítulos y documentos iniciales. |
| `dist/catalogue.js` | Fichas, galerías, álbumes y equivalencias de enlaces. |
| `dist/education.js` | Apartados educativos, introducción, principios y cuatro lecturas documentadas. |
| `dist/app.js` | Estructura de las páginas, portada, enlaces e interacciones. |
| `dist/styles.css` | Colores, tipografía, márgenes y adaptación a pantallas. |
| `dist/assets/` | Copias ligeras para la web. |
| `dist/local-gallery.json`, `dist/review/` | Fotografías de participantes para revisión local; ignoradas en Git. |
| `docs/procedencia-imagenes.json` | Correspondencia de cada imagen con su original y transformación técnica. |
| `docs/ARQUITECTURA.md` | Modelo de contenido y decisiones. |
| `docs/ESTADO.md` | Comprobaciones y trabajo pendiente. |
| `AGENTS.md` | Instrucciones de continuidad y guardado para futuras sesiones. |

Para añadir una obra, crear un registro en `catalogue` de `catalogue.js`, con ID y referencia estables, categoría, serie, capítulo y galería de fotografías. Cada foto incluye imagen, miniatura, referencia ARC, nombre de archivo y descripción. Registrar su procedencia y agrupación. Consultar `docs/CATALOGO.md`. El nombre de la imagen se escribe sin extensión.

Para incorporar contacto, definir `site.contactEmail` con el correo profesional aprobado. Hasta entonces no hay formulario ni dirección ficticia. La sección no recoge datos personales.

## Comprobar antes de guardar

```sh
npm run check
node --check dist/app.js
node --check dist/content.js
```

La comprobación valida relaciones, identificadores, galerías, lecturas, clasificación educativa y procedencia de cada imagen. Las fotografías extraídas de PDF se identifican mediante ARC y `sourcePage`. La revisión visual y de navegación debe hacerse también en el navegador.

## Guardado y recuperación

Repositorio de destino: https://github.com/enriquesegarrasanz-sudo/ENRIC-SEGARRA-PORTFOLIO

El punto inicial se identifica con `v0.1.0`; la ampliación del catálogo y la memoria, con `v0.2.0`. Los guardados posteriores deben describir qué cambió. Para cada bloque de trabajo terminado: comprobar, revisar los archivos, crear un commit y subirlo al repositorio. Antes de cambios grandes se conserva primero el estado existente. No hay un proceso de guardado continuo ejecutándose en segundo plano.

```sh
git status
git add dist docs README.md AGENTS.md CHANGELOG.md scripts package.json .gitignore .openai
git commit -m "Describe aquí el cambio terminado"
git push
```

Para volver a consultar la primera versión sin sobrescribir el trabajo actual:

```sh
git worktree add ../ENRIC-SEGARRA-v0.1.0 v0.1.0
```

GitHub respalda el código, los textos y los recursos seleccionados para el repositorio. **Los aproximadamente 45 GB del fondo original y las 108 fotografías de participantes de la revisión local no están incluidos en esa copia.** Se mantienen en el ordenador, con respaldo privado del material de revisión. El inventario completo y la entrevista interna tampoco forman parte del sitio público.

## Autoría y publicación

El repositorio fue indicado por la familia para conservar el trabajo. Su visibilidad es pública. No se añade una licencia de reutilización de las obras o fotografías: publicar el código de esta versión no cede derechos sobre los materiales artísticos.

No subir originales RAW, entrevistas en bruto, datos personales, imágenes de menores pendientes de permiso, obras ajenas sin atribuir, credenciales ni información de tarjetas. El tratamiento fotográfico para exposición o presentación editorial se hará posteriormente con copias y conservando la trazabilidad.
