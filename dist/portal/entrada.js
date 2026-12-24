// El vestíbulo y el archivo usan un único motor por documento.
(() => {
  "use strict";
  const ruta = () => location.hash.replace(/^#\/?/, "").split("?")[0].replace(/\/$/, "");
  const esInicio = () => ["", "inicio", "vestibulo", "archivo"].includes(ruta());
  const inicio = esInicio();
  const raiz = new URL("./", location.href);
  const html = document.documentElement;
  const enlace = (rel, href, props = {}) => {
    document.head.append(Object.assign(document.createElement("link"), { rel, href }, props));
  };
  window.addEventListener("hashchange", e => {
    if (["contenido", "contacto", "colecciones-3d"].includes(ruta())) return;
    if (inicio !== esInicio()) {
      e.stopImmediatePropagation();
      location.reload();
    }
  }, true);

  if (!inicio) {
    enlace("stylesheet", "styles.css?v=sala4");
    const app = document.createElement("script");
    app.type = "module";
    app.src = "app.js?v=sala4";
    document.addEventListener("DOMContentLoaded", () => document.head.append(app), {once:true});
    return;
  }
  html.classList.add("iniciando");
  const base = document.createElement("base");
  base.href = new URL("entradas/", raiz).href;
  document.head.append(base);
  enlace("preload", "ligera/umbral.webp", { as:"image", fetchPriority:"high" });
  enlace("stylesheet", "estilo.css?v=sala4");
  enlace("stylesheet", "vestibulo.css?v=sala4");
  const scripts = ["ligera/movil/catalogo.js?v=sala4", "ligera/movil/indice.js?v=sala4",
    "galeria.js?v=sala4", "vestibulo.js?v=sala4", "accesos.js?v=sala4"];
  for (const src of scripts) enlace("preload", src, { as:"script" });
  const red = navigator.connection;
  if (!matchMedia("(pointer:coarse), (max-width:760px)").matches &&
      !red?.saveData && !["slow-2g","2g","3g"].includes(red?.effectiveType) &&
      !(red?.rtt >= 350 || red?.downlink < 2.5) && "DecompressionStream" in window) {
    for (const src of ["base3d.js?v=sala4", "sala.js?v=sala4", "ligera/tres.js", "ligera/pareja.js?v=sala4",
      "ligera/formas/esc-009.js?v=sala4", "ligera/formas/mov-023.js?v=sala4"]) {
      enlace("preload", src, { as:"script", fetchPriority:"low" });
    }
  }
  document.addEventListener("DOMContentLoaded", async () => {
    document.body.className = "vestibulo";
    document.body.replaceChildren(document.getElementById("inicio-museo").content.cloneNode(true));
    document.addEventListener("click", event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || !["#archivo", "#contenido"].includes(link.hash)) return;
      event.preventDefault();
      const destino = document.querySelector(link.hash);
      destino?.scrollIntoView();
      destino?.focus({preventScroll:true});
    });
    try {
      for (const src of scripts) {
        await new Promise((resolve, reject) => {
          const js = Object.assign(document.createElement("script"), {
            async:false, src, onload:resolve, onerror:reject
          });
          document.head.append(js);
        });
      }
      if (!document.querySelector(".entrada")) throw Error("Falta el vestíbulo");
      if (ruta() === "archivo") document.getElementById("archivo")?.scrollIntoView({behavior:"instant"});
    } catch {
      location.replace(new URL("index.html#/obra/todas", raiz));
    } finally {
      html.classList.remove("iniciando");
    }
  }, {once:true});
})();
