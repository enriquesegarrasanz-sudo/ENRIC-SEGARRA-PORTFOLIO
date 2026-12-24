import { readFile, mkdir, writeFile, copyFile, stat, rename } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join, posix } from "node:path";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
import { works } from "../dist/content.js";

const base = fileURLToPath(new URL("../", import.meta.url));
process.chdir(base);
const files = execFileSync("git", ["ls-files", "-z", "--", "dist"], {
  encoding: "utf8", maxBuffer: 8 * 1024 * 1024
}).split("\0").filter(Boolean).map(name => name.slice(5));
const publicos = new Set(files.filter(name => {
  if (/^(review\/|local-gallery\.json$|galeria-3d\/)/.test(name)) return false;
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
assert.equal(coleccion.length, 217);
assert.equal(new Set(coleccion.map(w => w.ref)).size, referencias.size);
const enEntrada = path => comprobar(posix.normalize("entradas/" + path));
for (const obra of coleccion) {
  const {ref, id} = obra;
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
  comprobar("entradas/ligera/formas/" + ref + ".js");
  comprobar("recorrido/distancia/" + ref + ".js");
  comprobar("motor/mini/" + ref + ".webp");
  comprobar(museo.obras[ref].img);
  for (const foto of museo.obras[ref].fotos) comprobar(foto);
  for (const vista of museo.obras[ref].estudio) comprobar("motor/laminas/" + vista + ".webp");
  await stat("modelos-v4/" + ref + ".glb.gz");
}
assert.equal(coleccion.filter(w => mediosES.es3d(w.ref)).length, 68);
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
async function preparar(name, html) {
  const origen = join("dist", name);
  bytes += html ? Buffer.byteLength(html) : (await stat(origen)).size;
  if (prueba) return;
  const destino = join(temporal, name);
  await mkdir(dirname(destino), {recursive:true});
  if (html) await writeFile(destino, html);
  else await copyFile(origen, destino);
}
for (const name of publicos) await preparar(name);
for (const name of files.filter(n => n.startsWith("galeria-3d/") && n.endsWith(".html"))) {
  const guia = /personajes|floki|cartoon/.test(name);
  const destino = guia ? "../Abrir.html#enric-y-floki" : "../entradas/ligera/Visita.html";
  await preparar(name, `<!doctype html><html lang="es"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Museo de Enric Segarra i Garibo</title>
  <script>location.replace("${destino}"${guia ? "" : "+location.search+location.hash"})</script>
  <a href="${destino}">Entrar en el museo</a></html>`);
}
assert(bytes < 1_000_000_000, "Revisar el tamaño antes de publicar");
if (!prueba) await rename(temporal, salida);
console.log(coleccion.length, "fichas, 68 modelos y", museo.salas.length, "vistas de sala.", publicos.size, "archivos y accesos anteriores.", bytes, "bytes.");
