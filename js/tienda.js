/* Tienda: arma el catálogo desde data/productos.json, con secciones, buscador y filtros.
   Expone window.Aroma para el detalle de producto (modal.js) y el carrito (carrito.js). */
(function () {
  'use strict';

  var NUMERO = String(window.WHATSAPP_NUMERO || '').trim();
  var PENDIENTE = !/^\d{8,15}$/.test(NUMERO);

  // Secciones en el orden de la página. Hombre y mujer nunca se mezclan; árabes y body mists van aparte.
  var SECCIONES = [
    { id: 'mujer', titulo: 'Mujer', sub: 'Perfumes de diseñador' },
    { id: 'hombre', titulo: 'Hombre', sub: 'Perfumes de diseñador' },
    { id: 'arabes', titulo: 'Árabes', sub: 'Perfumería árabe' },
    { id: 'bodymist', titulo: 'Body mists', sub: "Victoria's Secret" }
  ];

  // Marcas que se reconocen al principio del nombre. Si no hay coincidencia, no se afirma ninguna marca.
  var MARCAS = ['Carolina Herrera', 'Jean Paul Gaultier', 'Nina Ricci', 'Paco Rabanne', 'Rabanne',
    'Victoria\'s Secret', 'Lattafa', 'Rasasi', 'Armaf', 'Afnan'];
  // Prefijos que se muestran bajo otra marca (la casa hoy se llama solo "Rabanne").
  var ALIAS_MARCA = { 'Paco Rabanne': 'Rabanne' };

  // ---------- Utilidades ----------
  function ars(n) {
    return '$ ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function normalizar(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function waUrl(texto) {
    return 'https://wa.me/' + encodeURIComponent(NUMERO) + '?text=' + encodeURIComponent(texto);
  }
  function waConsulta(p) {
    var msg = (window.MENSAJE_WHATSAPP || 'Hola! Quiero consultar por el {producto}').replace('{producto}', p.title);
    return waUrl(msg);
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';
  function svg(d, size, cls) {
    var s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('width', size || 18);
    s.setAttribute('height', size || 18);
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    if (cls) s.setAttribute('class', cls);
    var p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('fill', 'currentColor');
    p.setAttribute('d', d);
    s.appendChild(p);
    return s;
  }
  var D_WA = 'M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm0 18.15a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24s8.24 3.7 8.24 8.24-3.7 8.24-8.24 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.15.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.5.11-.11.25-.29.37-.43.13-.15.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z';
  var D_MAS = 'M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z';
  function iconoWa(size) { return svg(D_WA, size, 'icono-wa'); }

  // Silueta de frasco para productos sin foto (no es una foto del producto).
  function sinFoto(grande) {
    var box = el('div', 'sin-foto' + (grande ? ' sin-foto--grande' : ''));
    var s = document.createElementNS(SVG_NS, 'svg');
    s.setAttribute('viewBox', '0 0 64 64');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    s.setAttribute('class', 'sin-foto__frasco');
    s.innerHTML = '<rect x="25" y="4" width="14" height="9" rx="2.5" class="l-tapa"/><rect x="28" y="12" width="8" height="6" class="l-tapa" opacity=".85"/><path class="sin-foto__cuerpo" d="M32 17c13.8 0 22 8.6 22 20.5C54 50 45 60 32 60S10 50 10 37.5C10 25.6 18.2 17 32 17z"/><path class="sin-foto__gota" d="M32 29c-1.2 2.7-8 9.1-8 14.3a8 8 0 0 0 16 0C40 38.1 33.2 31.7 32 29z"/>';
    box.appendChild(s);
    box.appendChild(el('span', 'sin-foto__texto', 'Foto a confirmar'));
    return box;
  }

  // ---------- Datos ----------
  function concentracion(title) {
    if (/eau de parfum intense/i.test(title)) return { corto: 'EDP Intense', largo: 'Eau de Parfum Intense' };
    if (/eau de parfum/i.test(title)) return { corto: 'EDP', largo: 'Eau de Parfum' };
    if (/eau de toilette/i.test(title)) return { corto: 'EDT', largo: 'Eau de Toilette' };
    if (/body mist/i.test(title)) return { corto: 'Body mist', largo: 'Body mist' };
    if (/\d\s*ml\s+parfum\b/i.test(title)) return { corto: 'Parfum', largo: 'Parfum' };
    return null;
  }
  function preparar(p, i) {
    var marca = null, prefijo = '';
    for (var k = 0; k < MARCAS.length; k++) {
      if (p.name.indexOf(MARCAS[k] + ' ') === 0) { prefijo = MARCAS[k]; marca = ALIAS_MARCA[prefijo] || prefijo; break; }
    }
    var seccion = p.section === 'designer' ? p.gender : p.section;
    var corto = marca ? p.name.slice(prefijo.length + 1) : '';
    // "Carolina Herrera (clásico)": el nombre es la marca misma, se deja completo.
    if (/^\(/.test(corto)) corto = p.name;
    return {
      id: p.id,
      orden: i,
      seccion: seccion,
      marca: marca,
      // Sin marca reconocida se usa el título tal cual.
      nombre: marca ? corto : p.title,
      title: p.title,
      precio: (p.consultar || p.price == null) ? null : p.price,
      consultar: !!p.consultar || p.price == null,
      descripcion: p.description || '',
      imagenes: (p.images || []).map(function (src) { return src.replace(/^img\//, 'assets/img/productos/'); }),
      ml: p.sizeMl || null,
      conc: concentracion(p.title),
      busqueda: normalizar([p.title, marca, seccion === 'bodymist' ? 'body mist' : '', p.sizeMl ? p.sizeMl + 'ml ' + p.sizeMl + ' ml' : ''].join(' '))
    };
  }

  var A = window.Aroma = {
    productos: [],
    porId: {},
    secciones: SECCIONES,
    ars: ars,
    el: el,
    svg: svg,
    iconoWa: iconoWa,
    sinFoto: sinFoto,
    waUrl: waUrl,
    waConsulta: waConsulta,
    pendiente: PENDIENTE,
    D_MAS: D_MAS,
    // Abre el detalle / agrega al carrito: lo escuchan modal.js y carrito.js.
    abrir: function (id, origen) { document.dispatchEvent(new CustomEvent('aroma:abrir', { detail: { id: id, origen: origen } })); },
    agregar: function (id, origen) { document.dispatchEvent(new CustomEvent('aroma:agregar', { detail: { id: id, origen: origen } })); },
    listo: false
  };

  // ---------- Tarjeta ----------
  var nImg = 0;
  function tarjeta(p) {
    var li = el('li', 'prod' + (p.consultar ? ' prod--consultar' : ''));
    li.dataset.id = p.id;

    var foto = el('div', 'prod__foto');
    if (p.imagenes.length) {
      var img = document.createElement('img');
      img.src = p.imagenes[0];
      img.width = 675; img.height = 900;
      img.alt = p.title;
      img.decoding = 'async';
      img.loading = nImg++ < 4 ? 'eager' : 'lazy';
      foto.appendChild(img);
      if (p.imagenes.length > 1) {
        var n = el('span', 'prod__fotos', p.imagenes.length + ' fotos');
        foto.appendChild(n);
      }
    } else {
      foto.appendChild(sinFoto(false));
    }
    li.appendChild(foto);

    var info = el('div', 'prod__info');
    if (p.marca) info.appendChild(el('p', 'prod__marca', p.marca));
    var h = el('h3', 'prod__nombre');
    var abrir = el('button', 'prod__abrir', p.nombre);
    abrir.type = 'button';
    abrir.setAttribute('aria-haspopup', 'dialog');
    abrir.addEventListener('click', function () { A.abrir(p.id, abrir); });
    h.appendChild(abrir);
    info.appendChild(h);

    var det = el('p', 'prod__detalle');
    if (p.ml) det.appendChild(el('span', 'chip', p.ml + ' ml'));
    if (p.conc) det.appendChild(el('span', 'prod__conc', p.conc.corto));
    info.appendChild(det);

    var precio = el('p', 'prod__precio' + (p.consultar ? ' prod__precio--consultar' : ''), p.consultar ? 'Consultar' : ars(p.precio));
    info.appendChild(precio);
    li.appendChild(info);

    var acc = el('div', 'prod__acciones');
    if (p.consultar) {
      var a = el('a', 'btn btn--wa-linea');
      a.href = waConsulta(p);
      a.target = '_blank';
      a.rel = 'noopener';
      a.appendChild(iconoWa(17));
      a.appendChild(el('span', null, 'Consultar'));
      a.appendChild(el('span', 'oculto', ' por WhatsApp: ' + p.title + ' (abre WhatsApp)'));
      acc.appendChild(a);
    } else {
      var b = el('button', 'btn btn--agregar');
      b.type = 'button';
      b.dataset.agregar = p.id;
      b.appendChild(svg(D_MAS, 18));
      b.appendChild(el('span', 'btn__txt', 'Agregar'));
      b.appendChild(el('span', 'oculto', ' al carrito: ' + p.title));
      b.addEventListener('click', function () { A.agregar(p.id, b); });
      acc.appendChild(b);
    }
    li.appendChild(acc);
    return li;
  }

  // ---------- Catálogo ----------
  var estado = { seccion: '', texto: '', marca: '', tamano: '', precio: '', orden: 'marca' };
  var nodos = {}; // id -> li
  var grillas = {}; // seccion -> { sec, ul, cant }
  var $ = function (id) { return document.getElementById(id); };

  function seccionesUI() {
    var ul = $('secciones');
    var todas = [{ id: '', titulo: 'Todo' }].concat(SECCIONES);
    todas.forEach(function (s) {
      var li = el('li');
      var b = el('button', 'seccion-btn');
      b.type = 'button';
      b.dataset.seccion = s.id;
      b.appendChild(el('span', null, s.titulo));
      var n = s.id ? A.productos.filter(function (p) { return p.seccion === s.id; }).length : A.productos.length;
      b.appendChild(el('span', 'seccion-btn__cant', String(n)));
      b.setAttribute('aria-pressed', vistaActual === 'catalogo' && s.id === estado.seccion ? 'true' : 'false');
      b.addEventListener('click', function () {
        // Desde la home, la pestaña lleva al catálogo (queda en el historial para volver con "atrás").
        if (vistaActual === 'inicio') { location.hash = s.id || 'catalogo'; return; }
        estado.seccion = s.id;
        aplicar();
        guardarHash();
        var top = topCatalogo();
        if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'auto' });
      });
      li.appendChild(b);
      ul.appendChild(li);
    });
  }

  function catalogo() {
    var cont = $('secciones-catalogo');
    cont.textContent = '';
    SECCIONES.forEach(function (s) {
      var sec = el('section', 'seccion');
      sec.id = 'sec-' + s.id;
      sec.setAttribute('aria-labelledby', 'sec-' + s.id + '-t');
      var head = el('header', 'seccion__cabecera');
      var h = el('h2', 'seccion__titulo', s.titulo); h.id = 'sec-' + s.id + '-t';
      head.appendChild(h);
      var meta = el('p', 'seccion__meta');
      meta.appendChild(el('span', null, s.sub));
      var cant = el('span', 'seccion__cant');
      meta.appendChild(cant);
      head.appendChild(meta);
      sec.appendChild(head);
      var ul = el('ul', 'grilla');
      sec.appendChild(ul);
      cont.appendChild(sec);
      grillas[s.id] = { sec: sec, ul: ul, cant: cant };
    });
    A.productos.forEach(function (p) {
      var li = tarjeta(p);
      nodos[p.id] = li;
      grillas[p.seccion].ul.appendChild(li);
    });
  }

  function opcionesFiltros() {
    var marcas = {};
    var tamanos = {};
    A.productos.forEach(function (p) {
      if (p.marca) marcas[p.marca] = (marcas[p.marca] || 0) + 1;
      if (p.ml) tamanos[p.ml] = (tamanos[p.ml] || 0) + 1;
    });
    var fm = $('f-marca');
    Object.keys(marcas).sort(function (a, b) { return a.localeCompare(b, 'es'); }).forEach(function (m) {
      var o = el('option', null, m + ' (' + marcas[m] + ')'); o.value = m; fm.appendChild(o);
    });
    var ft = $('f-tamano');
    Object.keys(tamanos).map(Number).sort(function (a, b) { return a - b; }).forEach(function (t) {
      var o = el('option', null, t + ' ml (' + tamanos[t] + ')'); o.value = String(t); ft.appendChild(o);
    });
  }

  function cumple(p) {
    if (estado.seccion && p.seccion !== estado.seccion) return false;
    if (estado.marca && p.marca !== estado.marca) return false;
    if (estado.tamano && String(p.ml) !== estado.tamano) return false;
    if (estado.precio) {
      if (p.precio == null) return false;
      var r = estado.precio.split('-');
      if (r[0] && p.precio < Number(r[0])) return false;
      if (r[1] && p.precio > Number(r[1])) return false;
    }
    if (estado.texto) {
      var palabras = normalizar(estado.texto).split(/\s+/).filter(Boolean);
      for (var i = 0; i < palabras.length; i++) if (p.busqueda.indexOf(palabras[i]) === -1) return false;
    }
    return true;
  }

  function comparar(a, b) {
    if (estado.orden === 'precio-asc' || estado.orden === 'precio-desc') {
      // Los que se consultan van al final.
      if (a.precio == null && b.precio == null) return a.orden - b.orden;
      if (a.precio == null) return 1;
      if (b.precio == null) return -1;
      var d = estado.orden === 'precio-asc' ? a.precio - b.precio : b.precio - a.precio;
      return d || a.orden - b.orden;
    }
    var ma = a.marca || '~', mb = b.marca || '~';
    return ma.localeCompare(mb, 'es') || a.nombre.localeCompare(b.nombre, 'es');
  }

  function aplicar() {
    var visibles = 0;
    var porSeccion = {};
    var lista = A.productos.slice().sort(comparar);
    lista.forEach(function (p) {
      var ok = cumple(p);
      var li = nodos[p.id];
      li.hidden = !ok;
      grillas[p.seccion].ul.appendChild(li); // reordena
      if (ok) { visibles++; porSeccion[p.seccion] = (porSeccion[p.seccion] || 0) + 1; }
    });
    SECCIONES.forEach(function (s) {
      var n = porSeccion[s.id] || 0;
      grillas[s.id].sec.hidden = n === 0;
      grillas[s.id].cant.textContent = n + (n === 1 ? ' producto' : ' productos');
    });
    marcarPestanas();

    var total = A.productos.length;
    var filtrosActivos = [estado.marca, estado.tamano, estado.precio].filter(Boolean).length;
    var hayAlgo = filtrosActivos || estado.texto || estado.seccion;
    $('resultado').textContent = hayAlgo
      ? 'Mostrando ' + visibles + ' de ' + total + ' productos'
      : total + ' productos';
    $('vacio').hidden = visibles !== 0;
    var fc = $('filtros-cant');
    fc.hidden = !filtrosActivos;
    fc.textContent = filtrosActivos ? String(filtrosActivos) : '';
    $('f-limpiar').hidden = !(filtrosActivos || estado.texto || estado.orden !== 'marca');
  }

  function limpiar() {
    estado.texto = estado.marca = estado.tamano = estado.precio = '';
    estado.orden = 'marca';
    $('buscar').value = '';
    $('f-marca').value = $('f-tamano').value = $('f-precio').value = '';
    $('f-orden').value = 'marca';
    aplicar();
  }

  function guardarHash() {
    // Sin sección se usa #catalogo (sin hash se ve la home).
    var h = '#' + (estado.seccion || 'catalogo');
    try { history.replaceState(null, '', h); } catch (e) { /* file:// u otros */ }
  }

  // ---------- Vistas: home (sin hash o #inicio) y catálogo (#catalogo, #todo o #seccion) ----------
  var vistaActual = document.documentElement.getAttribute('data-vista') || 'inicio';
  function leerHash() {
    var h = '';
    try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) { h = location.hash.slice(1); }
    if (!h || h === 'inicio') return { vista: 'inicio', seccion: '' };
    var sec = SECCIONES.some(function (s) { return s.id === h; }) ? h : '';
    return { vista: 'catalogo', seccion: sec };
  }
  // En la home ninguna pestaña queda marcada; en el catálogo, la de la sección elegida.
  function marcarPestanas() {
    [].forEach.call(document.querySelectorAll('.seccion-btn'), function (b) {
      var on = vistaActual === 'catalogo' && b.dataset.seccion === estado.seccion;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function mostrarVista(v) {
    vistaActual = v;
    marcarPestanas();
    document.documentElement.setAttribute('data-vista', v);
    $('inicio').hidden = v !== 'inicio';
    document.querySelector('.cuerpo').hidden = v !== 'catalogo';
    document.querySelector('.saltar').setAttribute('href', v === 'inicio' ? '#inicio' : '#catalogo');
    document.dispatchEvent(new CustomEvent('aroma:vista', { detail: { vista: v } }));
  }
  A.vista = function () { return vistaActual; };
  // Posición de scroll para mostrar el catálogo bajo la barra fija. Si con esa posición quedaría
  // asomando una franja del encabezado (la barra todavía sin pegarse arriba), se baja hasta dejar
  // el encabezado entero fuera de vista, con la barra pegada arriba.
  function finCabecera() {
    var cab = document.querySelector('.cabecera');
    return cab.offsetTop + cab.offsetHeight;
  }
  function topCatalogo() {
    var top = $('catalogo').getBoundingClientRect().top + window.scrollY - document.querySelector('.barra').offsetHeight - 8;
    var fin = finCabecera();
    if (top > 0 && top < fin) top = fin;
    return Math.max(0, top);
  }
  // Al abrir la URL con #catalogo el navegador salta solo al ancla, a veces antes de que carguen las
  // tipografías (con el encabezado más alto) y dejando la franja. Mientras la persona no haya
  // scrolleado, se reacomoda en la posición correcta cuando terminan de cargar.
  var scrolleoPropio = false;
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) {
    window.addEventListener(ev, function () { scrolleoPropio = true; }, { once: true, passive: true });
  });
  function corregirFranja() {
    if (scrolleoPropio || vistaActual !== 'catalogo' || window.scrollY <= 0) return;
    window.scrollTo({ top: topCatalogo(), behavior: 'instant' });
  }
  window.addEventListener('load', function () {
    corregirFranja();
    // Desde acá los saltos a anclas vuelven a ser suaves.
    requestAnimationFrame(function () { document.documentElement.classList.remove('salto-inicial'); });
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(corregirFranja);
  function alCambiarHash() {
    var r = leerHash();
    var antes = vistaActual;
    mostrarVista(r.vista);
    if (r.vista === 'catalogo') {
      if (A.listo) { estado.seccion = r.seccion; aplicar(); }
      var destino = $('catalogo');
      window.scrollTo({ top: topCatalogo(), behavior: 'instant' });
      if (antes !== 'catalogo') destino.focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (antes !== 'inicio') $('inicio').focus({ preventScroll: true });
    }
  }
  mostrarVista(vistaActual);
  window.addEventListener('hashchange', alCambiarHash);

  function controles() {
    var t;
    $('buscar').addEventListener('input', function (e) {
      clearTimeout(t);
      var v = e.target.value;
      t = setTimeout(function () { estado.texto = v.trim(); aplicar(); }, 120);
    });
    [['f-marca', 'marca'], ['f-tamano', 'tamano'], ['f-precio', 'precio'], ['f-orden', 'orden']].forEach(function (par) {
      $(par[0]).addEventListener('change', function (e) { estado[par[1]] = e.target.value; aplicar(); });
    });
    $('f-limpiar').addEventListener('click', limpiar);
    document.querySelector('[data-limpiar]').addEventListener('click', function () {
      estado.seccion = '';
      limpiar();
      guardarHash();
      $('buscar').focus();
    });
    var tog = $('filtros-toggle');
    tog.addEventListener('click', function () {
      var abierto = tog.getAttribute('aria-expanded') === 'true';
      tog.setAttribute('aria-expanded', abierto ? 'false' : 'true');
      document.querySelector('.filtros').classList.toggle('is-abierto', !abierto);
    });
  }

  function aviso() {
    if (!PENDIENTE) return;
    var a = $('aviso-borrador');
    a.textContent = 'BORRADOR · Falta configurar el número de WhatsApp (js/config.js). Los pedidos y consultas todavía no funcionan.';
    a.hidden = false;
    console.warn('[Borrador] WHATSAPP_NUMERO sigue en "' + NUMERO + '". Editá js/config.js con el número real (solo dígitos).');
  }

  aviso();
  fetch('data/productos.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (data) {
      A.productos = data.map(preparar).filter(function (p) {
        return SECCIONES.some(function (s) { return s.id === p.seccion; });
      });
      A.productos.forEach(function (p) { A.porId[p.id] = p; });
      estado.seccion = leerHash().seccion;
      seccionesUI();
      catalogo();
      opcionesFiltros();
      controles();
      aplicar();
      A.listo = true;
      document.dispatchEvent(new CustomEvent('aroma:listo'));
      corregirFranja();
    })
    .catch(function (e) {
      $('secciones-catalogo').innerHTML = '<p class="cargando">No se pudieron cargar los productos. Abrí el sitio desde un servidor (por ejemplo <code>python3 -m http.server</code>) en vez de abrir el archivo directamente.</p>';
      console.error(e);
    });
})();
