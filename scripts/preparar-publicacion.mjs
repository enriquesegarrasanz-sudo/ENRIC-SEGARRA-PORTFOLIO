import { readFile, mkdir, copyFile, stat, rename } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join, posix } from "node:path";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { works } from "../dist/content.js";
import { cardSizes } from "../dist/collections.js";

const base = fileURLToPath(new URL("../", import.meta.url));
process.chdir(base);
const files = execFileSync("git", ["ls-files", "-z", "--", "dist"], {
  encoding: "utf8", maxBuffer: 8 * 1024 * 1024
}).split("\0").filter(Boolean).map(name => name.slice(5));
const publicos = new Set(files.filter(name => {
  if (/^(review\/|local-gallery\.json$)/.test(name)) return false;
  if (name.startsWith("galeria-3d/")) return name.endsWith(".html");
  if (name.startsWith("assets/")) return name.endsWith(".webp");
  return true;
}));
const faltan = new Set();
function comprobar(nombre) {
  if (!publicos.has(nombre)) faltan.add(nombre);
}
const datos = {};
for (const name of ["entradas/ligera/movil/catalogo.js", "entradas/ligera/movil/indice.js",
  "entradas/ligera/fotos-obra.js", "motor/datos.js", "portal/fichas.js"]) {
  runInNewContext(await readFile("dist/" + name, "utf8"), {window:datos});
}
const {coleccion, mediosES, fotosObraES, museo, catalogoWeb} = datos;
const referencias = new Map(works.map(w => [w.reference.toLowerCase(), w.id]));
// Los candidatos srcset también deben estar disponibles en el paquete público.
for (const [image, [ref, width, height, small, medium]] of Object.entries(cardSizes)) {
  const work = works.find(item => item.reference.toLowerCase() === ref);
  assert.equal(work?.thumb, image, "Revisar el encuadre de " + ref);
  assert(width > 0 && height > 0 && (small || medium));
  if (small) comprobar("entradas/ligera/archivo/" + ref + ".webp");
  if (medium) comprobar("entradas/ligera/movil/foto/" + ref + ".webp");
}
assert.equal(coleccion.length, 217);
assert.equal(new Set(coleccion.map(w => w.ref)).size, referencias.size);
// Un cambio de paquete no debe recuperar los guías antiguos ni perder los mapas de relieve.
comprobar("entradas/ligera/pareja-movil.js");
const parejaMovil = await readFile("dist/entradas/ligera/pareja-movil.js", "utf8");
const pareja = await readFile("dist/entradas/ligera/pareja.js", "utf8");
assert(parejaMovil.length < pareja.length / 3, "Revisar el peso de los guías móviles");
// Los dos paquetes deben conservar los mismos huesos, gestos y animación.
function articulaciones(fuente, nombre) {
  const marca = "const guias" + nombre + "=";
  const inicio = fuente.indexOf(marca);
  assert(inicio >= 0, "Falta el modelo de " + nombre);
  const datos = JSON.parse(fuente.slice(inicio + marca.length, fuente.indexOf("};", inicio) + 1));
  return [datos.orden, datos.datos, datos.piezas.map(parte => parte[0])];
}
for (const nombre of ["Enric", "Floki"]) {
  assert.deepEqual(articulaciones(parejaMovil, nombre), articulaciones(pareja, nombre), "Revisar el esqueleto de " + nombre);
}
const animacion = texto => texto.replace(/\r\n/g, "\n").replace(/^const guias(?:Enric|Floki)=.*$/gm, "");
assert.equal(animacion(parejaMovil), animacion(pareja), "La marcha debe coincidir en móvil y escritorio");
for (const funcion of ["brazoArticulado", "prendas", "createFather", "createDog"]) {
  assert([pareja, parejaMovil].every(datos => datos.includes("function " + funcion + "(")), "Revisar guías de sala y vestíbulo");
}
for (const nombre of ["assets/drawing-015178-catalogue.webp", "assets/hero-portrait-real-neutral-v3.webp",
    "motor/mini/rostro.webp", "motor/mini/perro.webp"]) comprobar(nombre);
// Evitar que al importar otra vez la colección reaparezcan las copias parciales.
for (const [ref, arc] of [["pin-014", "015122"], ["pin-060", "015202"]]) {
  const entrada = coleccion.find(o => o.ref === ref);
  const obra = works.find(o => o.reference.toLowerCase() === ref);
  const toma = fotosObraES[ref].fotos[0];
  assert.equal(obra.image, "arc-" + arc);
  assert.equal(obra.thumb, "thumb-" + arc);
  assert.equal(toma.src, "assets/" + obra.image + ".webp");
  assert.equal(toma.mini, "assets/" + obra.thumb + ".webp");
  assert.equal(entrada.foto, "../" + toma.src);
  assert.equal(mediosES.foto(ref), entrada.foto);
  assert.equal(mediosES.mini(ref), "../" + toma.mini);
  const archivoLocal = "entradas/ligera/texturas/arc-" + arc + ".js";
  comprobar(archivoLocal);
  const recurso = {};
  runInNewContext(await readFile("dist/" + archivoLocal, "utf8"), {window:{recurso}});
  const original = await readFile("dist/" + toma.src, "base64");
  assert.equal(recurso[toma.src] === "data:image/webp;base64," + original, true,
    "La textura local debe conservar la fotografía completa de " + ref);
}
comprobar("entradas/color-obra.css");
let acabados = 0;
const enEntrada = path => comprobar(posix.normalize("entradas/" + path));
for (const obra of coleccion) {
  const {ref, id} = obra;
  if (mediosES.es3d(ref)) comprobar("giros/" + ref + ".mp4");
  assert.equal(id, referencias.get(ref), ref);
  assert.equal(fotosObraES[ref].id, id, ref);
  enEntrada(obra.foto);
  enEntrada("ligera/archivo/" + ref + ".webp");
  for (let i=0; i<mediosES.num(ref); i++) {
    enEntrada(mediosES.mini(ref,i));
    enEntrada(mediosES.foto(ref,i));
  }
  for (const foto of fotosObraES[ref].fotos) {
    comprobar(foto.src);
    comprobar(foto.mini);
  }
  if (!mediosES.es3d(ref)) continue;
  assert.equal(catalogoWeb[ref], id);
  assert(museo.obras[ref]);
  const vista = "entradas/ligera/formas/" + ref + ".js";
  comprobar(vista);
  const contenido = await readFile("dist/" + vista, "utf8");
  const {partes, texturas} = JSON.parse(contenido.slice(contenido.indexOf("=")+1, -1));
  for (const parte of partes) {
    if (parte.normal >= 0) {
      assert(parte.uv && texturas[parte.tex] && texturas[parte.normal] && texturas[parte.rm], ref);
      acabados++;
    }
  }
  comprobar("recorrido/distancia/" + ref + ".js");
  comprobar("motor/mini/" + ref + ".webp");
  comprobar(museo.obras[ref].img);
  for (const foto of museo.obras[ref].fotos) comprobar(foto);
  for (const vista of museo.obras[ref].estudio) comprobar("motor/laminas/" + vista + ".webp");
  await stat("modelos-v4/" + ref + ".glb.gz");
}
assert.equal(coleccion.filter(w => mediosES.es3d(w.ref)).length, 68);
assert(acabados >= 487, "Faltan acabados del taller");
for (const sala of museo.salas) comprobar(sala.img);
for (const path of publicos) {
  if (!path.endsWith(".html") || path === "motor/paseo.html") continue;
  const html = await readFile("dist/" + path, "utf8");
  const baseURL = new URL(path, "https://enricsegarraigaribo.com/");
  const url = new URL(html.match(/<base href="([^"]+)"/)?.[1] || "", baseURL);
  for (const [,ref] of html.matchAll(/\b(?:src|href|poster)="([^"<> ]+)"/g)) {
    if (/^(?:#|data:|http|tel:|mailto:|recorrido\/jardin-animado.glb)/.test(ref)) continue;
    const destino = new URL(ref, url).pathname.slice(1);
    if (!destino || destino.startsWith("galeria-3d/") || destino.includes("'")) continue;
    comprobar(destino);
  }
}
assert(!faltan.size, "Recursos ausentes: " + [...faltan].join(", "));
const prueba = process.argv.includes("--check");
const salida = ".local/publicacion";
const temporal = salida + "-" + process.pid;
let bytes = 0;
async function preparar(name) {
  const origen = join("dist", name);
  const {size} = await stat(origen);
  assert(size <= 25 * 1024 * 1024, "Archivo demasiado grande para Cloudflare Pages: " + name);
  bytes += size;
  if (prueba) return;
  const destino = join(temporal, name);
  await mkdir(dirname(destino), {recursive:true});
  await copyFile(origen, destino);
}
for (const name of publicos) await preparar(name);
assert(bytes < 1_000_000_000, "Revisar el tamaño antes de publicar");
if (!prueba) await rename(temporal, salida);
console.log(coleccion.length, "fichas, 68 modelos y", museo.salas.length, "vistas de sala.", publicos.size, "archivos y accesos anteriores.", bytes, "bytes.");
