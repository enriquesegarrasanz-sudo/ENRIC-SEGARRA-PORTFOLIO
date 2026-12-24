// Los GLB completos se preparan solo si se pulsa el enlace de descarga.
(() => {
  const fuentes = "https://raw.githubusercontent.com/enriquesegarrasanz-sudo/ENRIC-SEGARRA-PORTFOLIO/25bc4e88b24bf6902aad09eb5fed4f3adaf589aa/descargas/";
  async function jardin() {
    const partes = await Promise.all([1, 2].map(async numero => {
      const respuesta = await fetch(fuentes + "jardin-animado-" + numero + ".gz");
      if (!respuesta.ok) throw Error("No se pudo leer el jardín");
      return respuesta.blob();
    }));
    const flujo = new Blob(partes).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(flujo).arrayBuffer();
  }
  document.addEventListener("click", async event => {
    const enlace = event.target.closest("a[download]");
    if (!enlace) return;
    const destino = new URL(enlace.href);
    const obra = destino.pathname.match(/\/obras\/((?:esc|mov)-\d{3})\.glb$/);
    if (!obra && !destino.pathname.endsWith("/recorrido/jardin-animado.glb")) return;
    event.preventDefault();
    if (enlace.getAttribute("aria-busy") === "true") return;
    const nombre = obra ? obra[1] : "jardin-animado";
    const etiqueta = [...enlace.childNodes];
    enlace.setAttribute("aria-busy", "true");
    enlace.textContent = "Preparando descarga…";
    try {
      const data = await (obra ? window.escultura.read(nombre) : jardin());
      if (new DataView(data).getUint32(0, true) !== 0x46546c67) throw Error("GLB incorrecto");
      const url = URL.createObjectURL(new Blob([data], {type:"model/gltf-binary"}));
      const guardar = document.createElement("a");
      guardar.href = url;
      guardar.download = nombre + ".glb";
      guardar.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      enlace.replaceChildren(...etiqueta);
    } catch {
      enlace.textContent = "No se pudo descargar. Reintentar";
    } finally {
      enlace.removeAttribute("aria-busy");
    }
  });
})();
