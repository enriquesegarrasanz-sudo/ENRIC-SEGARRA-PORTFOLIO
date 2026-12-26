// Se ejecuta antes del primer repintado. La visita normal mantiene su portada.
(() => {
  const params = new URLSearchParams(location.search);
  const ref = (history.state?.frente || params.get("obra") || "").trim().toLowerCase();
  const raiz = document.documentElement;
  if (!ref || params.has("animatica")) {
    raiz.classList.add("visor-listo");
    return;
  }
  raiz.classList.add("preparando-obra");

  // También sirve para enlaces compartidos y navegadores sin transición
  // entre documentos. La URL de la fotografía procede solo del catálogo.
  const obra = window.fotosObraES?.[ref];
  const paso = document.createElement("div");
  paso.id = "paso-obra";
  paso.setAttribute("role", "status");
  paso.setAttribute("aria-label", "Preparando la vista en sala");
  if (obra && !document.activeViewTransition && parent === window) {
    const foto = new Image();
    foto.alt = obra.titulo;
    foto.fetchPriority = "high";
    foto.decoding = "sync";
    foto.src = obra.fotos[0].src;
    paso.append(foto);
  }
  document.body.prepend(paso);

  const alternativa = document.getElementById("fallback");
  const observar = new MutationObserver(() => {
    if (!alternativa.hidden) mostrar();
  });
  observar.observe(alternativa, { attributes: true, attributeFilter: ["hidden"] });
  function mostrar() {
    if (!paso.isConnected) return;
    observar.disconnect();
    clearTimeout(limite);
    raiz.classList.replace("preparando-obra", "visor-listo");
    paso.remove();
    document.activeViewTransition?.skipTransition();
    if (parent !== window) parent.postMessage({ type: "museum-ready" }, location.protocol === "file:" ? "*" : location.origin);
  }
  // Señal del motor después de dibujar el destino, también al recargar la ficha.
  window.addEventListener("sala-dibujada", mostrar, { once: true });
  const limite = setTimeout(() => {
    if (!document.body.classList.contains("entered")) alternativa.hidden = false;
    mostrar();
  }, 25000);
})();
