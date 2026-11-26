/* Renderiza las listas a partir de data/precios.json */
(function () {
  'use strict';

  var NUMERO = String(window.WHATSAPP_NUMERO || '').trim();
  var PENDIENTE = !/^\d{8,15}$/.test(NUMERO);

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

  function card(it) {
    var li = el('li', 'item' + (it.unisex ? ' item--unisex' : ''));
    var fig = el('div', 'item__foto');
    var img = document.createElement('img');
    img.src = it.imagen;
    img.width = 480; img.height = 560;
    img.alt = [it.marca, it.nombre].filter(Boolean).join(' ');
    fig.appendChild(img);
    if (it.unisex) fig.appendChild(el('span', 'badge', 'Unisex'));
    li.appendChild(fig);

    var sinPrecio = it.consultar || it.precio == null;
    var precio = el('p', 'item__precio' + (sinPrecio ? ' item__precio--consultar' : ''));
    precio.appendChild(document.createTextNode(sinPrecio ? 'Consultar' : ars(it.precio)));
    li.appendChild(precio);

    if (it.marca) li.appendChild(el('p', 'item__marca', it.marca));
    li.appendChild(el('h4', 'item__nombre', it.nombre));
    li.appendChild(el('p', 'item__detalle', [it.tamano, it.tipo].filter(Boolean).join(' · ')));

    var a = el('a', 'btn', window.BOTON_TEXTO || 'Comprar ahora');
    a.href = waLink(it);
    a.target = '_blank';
    a.rel = 'noopener';
    li.appendChild(a);
    return li;
  }

  function section(s) {
    var sec = el('section', 'lista' + (s.destacada ? ' lista--oferta' : ''));
    sec.id = s.id;
    sec.setAttribute('aria-labelledby', s.id + '-t');
    var head = el('header', 'lista__cabecera');
    var h = el('h2', null, s.titulo); h.id = s.id + '-t';
    head.appendChild(h);
    if (s.subtitulo) head.appendChild(el('p', 'lista__sub', s.subtitulo));
    sec.appendChild(head);
    s.grupos.forEach(function (g) {
      var wrap = el('div', 'grupo');
      if (g.titulo) wrap.appendChild(el('h3', 'grupo__titulo', g.titulo));
      var ul = el('ul', 'grilla');
      g.items.forEach(function (it) { ul.appendChild(card(it)); });
      wrap.appendChild(ul);
      sec.appendChild(wrap);
    });
    return sec;
  }

  function tabs(data) {
    var ul = document.getElementById('tabs-lista');
    data.secciones.forEach(function (s) {
      var li = el('li');
      var a = el('a', 'tab', s.tab || s.titulo);
      a.href = '#' + s.id;
      a.dataset.target = s.id;
      li.appendChild(a); ul.appendChild(li);
    });
    var links = [].slice.call(ul.querySelectorAll('a'));
    function activar(id) {
      links.forEach(function (a) {
        var on = a.dataset.target === id;
        a.classList.toggle('is-activa', on);
        if (on) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
        if (on && ul.scrollWidth > ul.clientWidth) {
          var l = a.parentNode.offsetLeft - (ul.clientWidth - a.parentNode.offsetWidth) / 2;
          ul.scrollTo({ left: l, behavior: 'smooth' });
        }
      });
    }
    var secs = data.secciones.map(function (s) { return document.getElementById(s.id); });
    function onScroll() {
      var navH = document.getElementById('indice').offsetHeight + 8, cur = secs[0].id;
      secs.forEach(function (s) { if (s.getBoundingClientRect().top - navH <= 4) cur = s.id; });
      activar(cur);
    }
    var tick = false;
    window.addEventListener('scroll', function () {
      if (!tick) { tick = true; requestAnimationFrame(function () { onScroll(); tick = false; }); }
    }, { passive: true });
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
      if (location.hash) { var t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
    })
    .catch(function (e) {
      document.getElementById('listas').innerHTML = '<p class="cargando">No se pudieron cargar los precios. Abrí el sitio desde un servidor (por ejemplo <code>python3 -m http.server</code>) en vez de abrir el archivo directamente.</p>';
      console.error(e);
    });
})();
