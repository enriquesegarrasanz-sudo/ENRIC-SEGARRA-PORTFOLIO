// El vestíbulo y el archivo usan un único motor por documento.
(() => {
  "use strict";
  const ruta = () => location.hash.replace(/^#\/?/, "").split("?")[0].replace(/\/$/, "");
  const esInicio = () => ["", "inicio", "vestibulo", "archivo", "contenido"].includes(ruta());
  const inicio = esInicio();
  const raiz = new URL("./", location.href);
  const html = document.documentElement;
  const enlace = (rel, href, props = {}) => {
    const link = Object.assign(document.createElement("link"), { rel, href }, props);
    if (rel === "stylesheet") link.setAttribute("blocking", "render");
    document.head.append(link);
    return link;
  };
  window.addEventListener("hashchange", e => {
    if (inicio && esInicio()) {
      const section = document.getElementById(ruta() === "archivo" ? "archivo" : "contenido");
      section?.scrollIntoView();
      section?.focus({ preventScroll: true });
      return;
    }
    if (inicio !== esInicio()) {
      e.stopImmediatePropagation();
      location.reload();
    }
  }, true);

  if (!inicio) {
    html.classList.add("cargando-archivo");
    enlace("preload", "entradas/color-obra.css?v=paso14", {as:"style"});
    enlace("stylesheet", "styles.css?v=revision14");
    for (const href of ["app.js?v=paso14", "catalogue.js?v=paso14", "content.js?v=paso14"]) {
      enlace("modulepreload", href);
    }
    const app = document.createElement("script");
    app.type = "module";
    app.src = "app.js?v=paso14";
    app.onerror = () => {
      html.classList.remove("cargando-archivo");
      const aviso = document.createElement("p");
      aviso.setAttribute("role", "alert");
      aviso.textContent = "No se pudo cargar el archivo. ";
      const repetir = document.createElement("button");
      repetir.textContent = "Reintentar";
      repetir.onclick = () => location.reload();
      aviso.append(repetir);
      document.getElementById("contenido").prepend(aviso);
    };
    document.addEventListener("DOMContentLoaded", () => document.head.append(app), {once:true});
    return;
  }
  html.classList.add("iniciando");
  const base = document.createElement("base");
  base.href = new URL("entradas/", raiz).href;
  document.head.append(base);
  enlace("preload", "ligera/umbral.webp", { as:"image", fetchPriority:"high" });
  enlace("preload", "color-obra.css?v=paso14", { as:"style" });
  // El carrusel mide el espacio al nacer: esperar al CSS incluido por @import.
  const estilos = Promise.all(["estilo.css?v=paso14", "vestibulo.css?v=revision12"].map(href =>
    new Promise(resolve => enlace("stylesheet", href, {
      onload: () => resolve(true), onerror: () => resolve(false)
    }))
  ));
  const scripts = ["ligera/movil/catalogo.js?v=paso14", "ligera/movil/indice.js?v=paso14",
    "galeria.js?v=paso14", "vestibulo.js?v=paso14", "accesos.js?v=paso14"];
  for (const src of scripts) enlace("preload", src, { as:"script" });
  document.addEventListener("DOMContentLoaded", async () => {
    if (!(await estilos).every(Boolean)) {
      location.replace(new URL("#/obra/todas", raiz));
      return;
    }
    document.body.className = "vestibulo";
    document.body.replaceChildren(document.getElementById("inicio-museo").content.cloneNode(true));
    document.addEventListener("click", event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || !["#archivo", "#contenido"].includes(link.hash)) return;
      event.preventDefault();
      const destino = document.querySelector(link.hash);
      // Los enlaces dentro de un diálogo deben cerrarlo antes de mover el foco.
      const ir = () => {
        destino?.scrollIntoView();
        destino?.focus({preventScroll:true});
      };
      const dialogo = link.closest("dialog[open]");
      if (dialogo) dialogo.addEventListener("close", ir, {once:true});
      else ir();
    });
    try {
      // async=false mantiene el orden y evita cinco esperas de red encadenadas.
      await Promise.all(scripts.map(src =>
        new Promise((resolve, reject) => {
          const js = Object.assign(document.createElement("script"), {
            async:false, src, onload:resolve, onerror:reject
          });
          document.head.append(js);
        })
      ));
      if (!document.querySelector(".entrada")) throw Error("Falta el vestíbulo");
      // La imagen y los controles tienen prioridad frente a las mallas del vestíbulo.
      const red = navigator.connection;
      if (ruta() !== "archivo" && !location.hash.includes("?sala=") &&
          !matchMedia("(pointer:coarse), (max-width:760px), (prefers-reduced-motion: reduce)").matches &&
          !red?.saveData && !["slow-2g","2g","3g"].includes(red?.effectiveType) &&
          !(red?.rtt >= 350 || red?.downlink < 2.5) && "DecompressionStream" in window) {
        for (const src of ["ligera/tres.js",
          "ligera/formas/esc-009.js?v=paso5", "ligera/formas/mov-023.js?v=paso5"]) {
          enlace("preload", src, { as:"script", fetchPriority:"low" });
        }
      }
      if (ruta() === "archivo") document.getElementById("archivo")?.scrollIntoView({behavior:"instant"});
    } catch {
      location.replace(new URL("#/obra/todas", raiz));
    } finally {
      html.classList.remove("iniciando");
    }
  }, {once:true});
})();
