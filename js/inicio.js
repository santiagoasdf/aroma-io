/* Home: carrusel "En vitrina" con fotos de productos del catálogo, accesos a secciones y botón de WhatsApp.
   El carrusel desliza con el dedo (scroll-snap), tiene flechas, puntos y pase automático que se pausa
   al interactuar. Con "reducir movimiento" no hay pase automático ni transiciones. */
(function () {
  'use strict';
  var A = window.Aroma;
  if (!A) return;
  var el = A.el;
  var $ = function (id) { return document.getElementById(id); };

  // Productos en vitrina y la foto (de las que ya tiene el producto) que se usa en cada uno.
  // Se eligieron fotos de fondo blanco, sin flyers ni precios impresos. Los productos "Consultar" se saltean solos.
  var VITRINA = [
    { id: 'rabanne-lady-million-edp', foto: '1.jpg' },
    { id: 'rabanne-phantom-intense-edp', foto: '1.jpg' },
    { id: 'afnan-9pm', foto: '5.jpg' },
    { id: 'carolina-herrera-good-girl-supreme-edp', foto: '1.jpg' },
    { id: 'vs-amber-romance', foto: '2.jpg' },
    { id: 'rabanne-invictus-victory-elixir', foto: '1.jpg' }
  ];
  var INTERVALO = 5500; // ms entre pases automáticos
  var REANUDAR = 6000; // ms sin tocar antes de volver a pasar solo

  // ---------- WhatsApp ----------
  var wa = $('inicio-wa');
  if (A.pendiente) {
    wa.removeAttribute('href');
    wa.setAttribute('aria-disabled', 'true');
  } else {
    wa.href = A.waUrl('Hola! Quiero comprar un perfume.');
  }

  // ---------- Carrusel ----------
  var raiz = $('carrusel');
  var pista = $('carrusel-pista');
  var puntosBox = $('carrusel-puntos');
  var prev = raiz.querySelector('.carrusel__btn--prev');
  var next = raiz.querySelector('.carrusel__btn--next');
  var pausaBtn = raiz.querySelector('.carrusel__pausa');
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var slides = [];
  var puntos = [];
  var actual = 0;
  var timer = null;
  var pausadoPorUsuario = false; // botón de pausa
  var motivos = {}; // pausas temporales: hover, foco, toque, dialogo, vista, oculto
  var tReanudar = null;

  function reducido() { return mq.matches; }
  function seccionTitulo(id) {
    for (var i = 0; i < A.secciones.length; i++) if (A.secciones[i].id === id) return A.secciones[i].titulo;
    return '';
  }

  function slide(p, foto, i, n) {
    var s = el('div', 'slide');
    s.setAttribute('role', 'group');
    s.setAttribute('aria-roledescription', 'diapositiva');
    s.setAttribute('aria-label', (i + 1) + ' de ' + n);
    s.dataset.id = p.id;

    var marco = el('div', 'slide__foto');
    var img = document.createElement('img');
    img.src = foto;
    img.alt = p.title;
    img.width = 900; img.height = 900;
    img.decoding = 'async';
    if (i > 0) img.loading = 'lazy';
    marco.appendChild(img);
    s.appendChild(marco);

    var info = el('div', 'slide__info');
    var h = el('h3', 'slide__nombre');
    var b = el('button', 'slide__abrir');
    b.type = 'button';
    b.setAttribute('aria-haspopup', 'dialog');
    if (p.marca) b.appendChild(el('span', 'slide__marca', p.marca));
    b.appendChild(el('span', 'slide__prod', p.nombre));
    b.addEventListener('click', function () { A.abrir(p.id, b); });
    h.appendChild(b);
    info.appendChild(h);
    var det = el('p', 'slide__detalle');
    det.appendChild(el('span', 'slide__seccion', seccionTitulo(p.seccion)));
    if (p.ml) det.appendChild(el('span', 'slide__chip', p.ml + ' ml'));
    if (p.conc) det.appendChild(el('span', null, p.conc.corto));
    info.appendChild(det);
    info.appendChild(el('p', 'slide__precio', A.ars(p.precio)));
    var ver = el('span', 'slide__ver', 'Ver detalle');
    ver.setAttribute('aria-hidden', 'true');
    info.appendChild(ver);
    s.appendChild(info);
    return s;
  }

  function ancho() { return Math.max(1, pista.clientWidth); }
  function indiceScroll() { return Math.round(pista.scrollLeft / ancho()); }

  function marcar(i) {
    actual = i;
    slides.forEach(function (s, k) {
      var on = k === i;
      s.setAttribute('aria-hidden', on ? 'false' : 'true');
      s.querySelector('.slide__abrir').tabIndex = on ? 0 : -1;
    });
    puntos.forEach(function (b, k) { b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
  }

  function ir(i, auto) {
    var n = slides.length;
    if (!n) return;
    i = ((i % n) + n) % n;
    pista.scrollTo({ left: i * ancho(), behavior: reducido() ? 'auto' : 'smooth' });
    marcar(i);
    if (!auto) interaccion();
  }

  // ----- Pase automático -----
  function puedeAndar() {
    if (reducido() || pausadoPorUsuario || slides.length < 2) return false;
    for (var k in motivos) if (motivos[k]) return false;
    return true;
  }
  function actualizar() {
    clearInterval(timer);
    timer = null;
    if (puedeAndar()) timer = setInterval(function () { ir(actual + 1, true); }, INTERVALO);
    // Mientras pasa solo, los cambios no se anuncian; detenido, sí.
    pista.setAttribute('aria-live', timer ? 'off' : 'polite');
  }
  function motivo(nombre, activo) { motivos[nombre] = activo; actualizar(); }
  // Tras tocar flechas, puntos o deslizar: se pausa y se reanuda solo después de un rato sin tocar.
  function interaccion() {
    motivos.interaccion = true;
    actualizar();
    clearTimeout(tReanudar);
    tReanudar = setTimeout(function () { motivos.interaccion = false; actualizar(); }, REANUDAR);
  }
  function pintarPausa() {
    pausaBtn.hidden = reducido() || slides.length < 2;
    pausaBtn.setAttribute('aria-label', pausadoPorUsuario ? 'Reanudar el pase automático' : 'Pausar el pase automático');
    pausaBtn.setAttribute('aria-pressed', pausadoPorUsuario ? 'true' : 'false');
    pausaBtn.classList.toggle('is-pausado', pausadoPorUsuario);
  }

  function armar() {
    var lista = VITRINA.map(function (v) {
      var p = A.porId[v.id];
      if (!p || p.consultar || p.precio == null || !p.imagenes.length) return null;
      var foto = p.imagenes.filter(function (src) { return src.slice(-v.foto.length - 1) === '/' + v.foto; })[0] || p.imagenes[0];
      return { p: p, foto: foto };
    }).filter(Boolean);
    pista.textContent = '';
    puntosBox.textContent = '';
    slides = lista.map(function (x, i) {
      var s = slide(x.p, x.foto, i, lista.length);
      pista.appendChild(s);
      return s;
    });
    puntos = lista.map(function (x, i) {
      var b = el('button', 'carrusel__punto');
      b.type = 'button';
      b.setAttribute('aria-label', 'Ver ' + (i + 1) + ' de ' + lista.length + ': ' + (x.p.marca ? x.p.marca + ' ' : '') + x.p.nombre);
      b.addEventListener('click', function () { ir(i); });
      puntosBox.appendChild(b);
      return b;
    });
    raiz.hidden = !slides.length;
    raiz.classList.toggle('is-uno', slides.length < 2);
    marcar(0);
    pintarPausa();
    actualizar();
  }

  prev.addEventListener('click', function () { ir(actual - 1); });
  next.addEventListener('click', function () { ir(actual + 1); });
  pausaBtn.addEventListener('click', function () {
    pausadoPorUsuario = !pausadoPorUsuario;
    pintarPausa();
    actualizar();
  });

  // Deslizar con el dedo o la rueda: al terminar el scroll se marca el slide visible.
  var tScroll;
  pista.addEventListener('scroll', function () {
    clearTimeout(tScroll);
    tScroll = setTimeout(function () {
      var i = indiceScroll();
      if (i !== actual) marcar(i);
    }, 80);
  }, { passive: true });
  pista.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); ir(actual - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); ir(actual + 1); }
  });

  // Pausas: puntero encima, foco adentro, dedo apoyado.
  raiz.addEventListener('mouseenter', function () { motivo('hover', true); });
  raiz.addEventListener('mouseleave', function () { motivo('hover', false); });
  raiz.addEventListener('focusin', function () { motivo('foco', true); });
  raiz.addEventListener('focusout', function (e) { if (!raiz.contains(e.relatedTarget)) motivo('foco', false); });
  pista.addEventListener('touchstart', function () { motivo('toque', true); }, { passive: true });
  pista.addEventListener('touchend', function () { motivo('toque', false); interaccion(); }, { passive: true });
  pista.addEventListener('touchcancel', function () { motivo('toque', false); interaccion(); }, { passive: true });

  // Pausas por contexto: pestaña oculta, carrusel fuera de pantalla, otra vista o ventana emergente abierta.
  document.addEventListener('visibilitychange', function () { motivo('oculto', document.hidden); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (ent) { motivo('fuera', !ent[0].isIntersecting); }, { threshold: 0.35 }).observe(raiz);
  }
  document.addEventListener('aroma:vista', function (e) { motivo('vista', e.detail.vista !== 'inicio'); });
  motivo('vista', A.vista && A.vista() !== 'inicio');
  [$('detalle'), $('carrito')].forEach(function (d) {
    if (!d) return;
    new MutationObserver(function () { motivo('dialogo', !!document.querySelector('dialog[open]')); }).observe(d, { attributes: true, attributeFilter: ['open'] });
  });
  var cambioMq = function () { pintarPausa(); actualizar(); };
  if (mq.addEventListener) mq.addEventListener('change', cambioMq); else if (mq.addListener) mq.addListener(cambioMq);
  // Al cambiar el ancho, se reacomoda en el slide actual.
  var tResize;
  window.addEventListener('resize', function () {
    clearTimeout(tResize);
    tResize = setTimeout(function () { pista.scrollTo({ left: actual * ancho(), behavior: 'auto' }); }, 120);
  });

  // ---------- Accesos: cantidad por sección ----------
  function cantidades() {
    [].forEach.call(document.querySelectorAll('[data-cant]'), function (s) {
      var n = A.productos.filter(function (p) { return p.seccion === s.dataset.cant; }).length;
      s.textContent = n ? (n === 1 ? '1 producto' : n + ' productos') : '';
    });
  }

  function iniciar() { armar(); cantidades(); }
  if (A.listo) iniciar(); else document.addEventListener('aroma:listo', iniciar);
})();
