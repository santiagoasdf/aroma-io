/* Renderiza las listas a partir de data/precios.json */
(function () {
  'use strict';

  var NUMERO = String(window.WHATSAPP_NUMERO || '').trim();
  var PENDIENTE = !/^\d{8,15}$/.test(NUMERO);
  var ESCRITORIO = window.matchMedia('(min-width: 1100px)');
  var SIN_MOVIMIENTO = window.matchMedia('(prefers-reduced-motion: reduce)');

  // $ 123.456 (formato ARS, sin decimales)
  function ars(n) {
    return '$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function waLink(it) {
    var producto = [it.marca, it.nombre, it.tamano].filter(Boolean).join(' ');
    var msg = (window.MENSAJE_WHATSAPP || 'Hola! Quiero consultar por el {producto}').replace('{producto}', producto);
    return 'https://wa.me/' + encodeURIComponent(NUMERO) + '?text=' + encodeURIComponent(msg);
  }

  // Ícono de WhatsApp (trazo propio, hereda el color del botón)
  var SVG_NS = 'http://www.w3.org/2000/svg';
  function iconoWa() {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'btn-wa__icono');
    var p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('fill', 'currentColor');
    p.setAttribute('d', 'M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24s8.24 3.7 8.24 8.24-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.15.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z');
    svg.appendChild(p);
    return svg;
  }

  var nImg = 0;
  function card(it, nivel) {
    var li = el('li', 'prod' + (it.unisex ? ' prod--unisex' : ''));

    var fig = el('div', 'prod__foto');
    var img = document.createElement('img');
    img.src = it.imagen;
    img.width = 480; img.height = 560;
    img.alt = [it.marca, it.nombre].filter(Boolean).join(' ');
    img.decoding = 'async';
    if (nImg++ >= 4) img.loading = 'lazy';
    fig.appendChild(img);
    if (it.unisex) fig.appendChild(el('span', 'etiqueta', 'Unisex'));
    li.appendChild(fig);

    var info = el('div', 'prod__info');
    if (it.marca) info.appendChild(el('p', 'prod__marca', it.marca));
    info.appendChild(el(nivel, 'prod__nombre', it.nombre));
    var det = el('p', 'prod__detalle');
    if (it.tamano) det.appendChild(el('span', 'prod__ml', it.tamano));
    if (it.tipo) det.appendChild(el('span', 'prod__tipo', it.tipo));
    info.appendChild(det);

    var sinPrecio = it.consultar || it.precio == null;
    var precio = el('p', 'prod__precio' + (sinPrecio ? ' prod__precio--consultar' : ''));
    precio.textContent = sinPrecio ? 'Consultar' : ars(it.precio);
    info.appendChild(precio);
    li.appendChild(info);

    var a = el('a', 'btn-wa');
    a.href = waLink(it);
    a.target = '_blank';
    a.rel = 'noopener';
    a.appendChild(iconoWa());
    a.appendChild(el('span', null, window.BOTON_TEXTO || 'Comprar ahora'));
    a.appendChild(el('span', 'oculto', ': ' + [it.marca, it.nombre, it.tamano].filter(Boolean).join(' ') + ' (abre WhatsApp)'));
    li.appendChild(a);
    return li;
  }

  function contar(s) {
    return s.grupos.reduce(function (n, g) { return n + g.items.length; }, 0);
  }

  function section(s) {
    var sec = el('section', 'lista' + (s.destacada ? ' lista--oferta' : ''));
    sec.id = s.id;
    sec.setAttribute('aria-labelledby', s.id + '-t');
    var head = el('header', 'lista__cabecera');
    var h = el('h2', 'lista__titulo', s.titulo); h.id = s.id + '-t';
    head.appendChild(h);
    var meta = el('p', 'lista__meta');
    if (s.subtitulo) meta.appendChild(el('span', 'lista__sub', s.subtitulo));
    var n = contar(s);
    meta.appendChild(el('span', 'lista__cant', n + (n === 1 ? ' producto' : ' productos')));
    head.appendChild(meta);
    sec.appendChild(head);
    s.grupos.forEach(function (g) {
      var wrap = el('div', 'grupo');
      if (g.titulo) wrap.appendChild(el('h3', 'grupo__titulo', g.titulo));
      var ul = el('ul', 'grilla');
      g.items.forEach(function (it) { ul.appendChild(card(it, g.titulo ? 'h4' : 'h3')); });
      wrap.appendChild(ul);
      sec.appendChild(wrap);
    });
    return sec;
  }

  function tabs(data) {
    var ul = document.getElementById('tabs-lista');
    data.secciones.forEach(function (s) {
      var li = el('li');
      var a = el('a', 'tab' + (s.destacada ? ' tab--oferta' : ''));
      a.href = '#' + s.id;
      a.dataset.target = s.id;
      a.appendChild(el('span', 'tab__nombre', s.tab || s.titulo));
      a.appendChild(el('span', 'tab__cant', String(contar(s))));
      li.appendChild(a); ul.appendChild(li);
    });
    var links = [].slice.call(ul.querySelectorAll('a'));
    var actual = null;
    function activar(id) {
      if (id === actual) return;
      actual = id;
      links.forEach(function (a) {
        var on = a.dataset.target === id;
        a.classList.toggle('is-activa', on);
        if (on) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
        if (on && ul.scrollWidth > ul.clientWidth + 1) {
          var l = a.parentNode.offsetLeft - (ul.clientWidth - a.parentNode.offsetWidth) / 2;
          ul.scrollTo({ left: l, behavior: SIN_MOVIMIENTO.matches ? 'auto' : 'smooth' });
        }
      });
    }
    var secs = data.secciones.map(function (s) { return document.getElementById(s.id); });
    function onScroll() {
      var off = ESCRITORIO.matches ? 40 : document.getElementById('indice').offsetHeight + 12;
      var cur = secs[0].id;
      secs.forEach(function (s) { if (s.getBoundingClientRect().top - off <= 4) cur = s.id; });
      // Al llegar al final de la página, la última lista queda activa.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) cur = secs[secs.length - 1].id;
      activar(cur);
    }
    var tick = false;
    window.addEventListener('scroll', function () {
      if (!tick) { tick = true; requestAnimationFrame(function () { onScroll(); tick = false; }); }
    }, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    onScroll();
  }

  function aviso() {
    if (!PENDIENTE) return;
    var a = document.getElementById('aviso-borrador');
    a.textContent = 'BORRADOR · Falta configurar el número de WhatsApp (js/config.js). Los botones “Comprar ahora” todavía no funcionan.';
    a.hidden = false;
    console.warn('[Borrador] WHATSAPP_NUMERO sigue en "' + NUMERO + '". Editá js/config.js con el número real (solo dígitos).');
  }

  aviso();
  fetch('data/precios.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) {
      var main = document.getElementById('listas');
      main.textContent = '';
      data.secciones.forEach(function (s) { main.appendChild(section(s)); });
      document.getElementById('pie-nota').textContent = data.nota || '';
      tabs(data);
      if (location.hash) {
        var t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        if (t) t.scrollIntoView();
      }
    })
    .catch(function (e) {
      document.getElementById('listas').innerHTML = '<p class="cargando">No se pudieron cargar los precios. Abrí el sitio desde un servidor (por ejemplo <code>python3 -m http.server</code>) en vez de abrir el archivo directamente.</p>';
      console.error(e);
    });
})();
