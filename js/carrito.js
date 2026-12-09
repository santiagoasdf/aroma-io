/* Carrito: se guarda en localStorage y el pedido se manda por WhatsApp (sin pagos ni backend). */
(function () {
  'use strict';
  var A = window.Aroma;
  if (!A) return;
  var el = A.el;
  var CLAVE = 'aroma-carrito-v1';
  var MAX = 20;
  var items = []; // [{ id, cant }]
  var $ = function (id) { return document.getElementById(id); };
  var dlg = $('carrito');
  var origen = null;

  // ---------- Estado ----------
  function leer() {
    try {
      var v = JSON.parse(localStorage.getItem(CLAVE) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function limpiar(lista) {
    var vistos = {};
    return lista.filter(function (it) {
      var p = it && A.porId[it.id];
      if (!p || p.consultar || vistos[it.id]) return false;
      vistos[it.id] = true;
      it.cant = Math.max(1, Math.min(MAX, parseInt(it.cant, 10) || 1));
      return true;
    }).map(function (it) { return { id: it.id, cant: it.cant }; });
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch (e) { /* modo privado */ }
    pintar();
  }
  function unidades() { return items.reduce(function (n, it) { return n + it.cant; }, 0); }
  function total() { return items.reduce(function (t, it) { return t + A.porId[it.id].precio * it.cant; }, 0); }

  function agregar(id, cant) {
    var p = A.porId[id];
    if (!p || p.consultar) return false;
    var it = items.filter(function (x) { return x.id === id; })[0];
    if (it) it.cant = Math.min(MAX, it.cant + (cant || 1));
    else items.push({ id: id, cant: cant || 1 });
    guardar();
    return true;
  }
  function cambiar(id, delta) {
    items = items.map(function (it) {
      if (it.id === id) it.cant = Math.max(0, Math.min(MAX, it.cant + delta));
      return it;
    }).filter(function (it) { return it.cant > 0; });
    guardar();
  }
  function quitar(id) {
    items = items.filter(function (it) { return it.id !== id; });
    guardar();
  }

  // ---------- Mensaje de WhatsApp ----------
  function mensaje() {
    var lineas = [window.MENSAJE_PEDIDO || 'Hola! Quiero hacer este pedido:', ''];
    items.forEach(function (it) {
      var p = A.porId[it.id];
      var l = '• ' + it.cant + ' x ' + p.title + ': ' + A.ars(p.precio * it.cant);
      if (it.cant > 1) l += ' (' + A.ars(p.precio) + ' c/u)';
      lineas.push(l);
    });
    lineas.push('', 'Total: ' + A.ars(total()));
    return lineas.join('\n');
  }
  A.carrito = { items: function () { return items.slice(); }, mensaje: mensaje, total: total };

  // ---------- Interfaz ----------
  var D_BOLSA = 'M7 7V6a5 5 0 0 1 10 0v1h2.2a1 1 0 0 1 1 .92l1 13A1 1 0 0 1 20.2 22H3.8a1 1 0 0 1-1-1.08l1-13A1 1 0 0 1 4.8 7H7zm2 0h6V6a3 3 0 0 0-6 0v1zM5.7 9l-.85 11h14.3L18.3 9H17v2h-2V9H9v2H7V9H5.7z';

  // Botón en la barra fija
  var btn = el('button', 'carrito-btn');
  btn.type = 'button';
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.appendChild(A.svg(D_BOLSA, 20));
  btn.appendChild(el('span', 'carrito-btn__txt', 'Carrito'));
  var badge = el('span', 'carrito-btn__cant');
  badge.setAttribute('aria-hidden', 'true');
  btn.appendChild(badge);
  btn.addEventListener('click', function () { abrir(btn); });
  $('barra-acciones').appendChild(btn);

  // Barra inferior en celular cuando hay productos
  var barraInf = $('barra-carrito');
  var barraBtn = barraInf.querySelector('button');
  barraBtn.addEventListener('click', function () { abrir(barraBtn); });

  // Aviso al agregar
  var aviso = el('div', 'aviso-carrito');
  aviso.setAttribute('role', 'status');
  aviso.setAttribute('aria-live', 'polite');
  document.body.appendChild(aviso);
  var tAviso;
  function avisar(p) {
    var abierto = document.querySelector('dialog[open]');
    var destino = abierto && abierto !== dlg ? abierto : document.body;
    if (aviso.parentNode !== destino) destino.appendChild(aviso);
    aviso.textContent = '';
    var txt = el('span', null, 'Agregaste ' + (p.marca ? p.marca + ' ' + p.nombre : p.title) + ' al carrito.');
    var ver = el('button', 'aviso-carrito__ver', 'Ver carrito');
    ver.type = 'button';
    ver.addEventListener('click', function () {
      var d = document.querySelector('dialog[open]');
      if (d && d !== dlg) d.close();
      abrir(btn);
    });
    aviso.appendChild(txt);
    aviso.appendChild(ver);
    aviso.classList.add('is-visible');
    clearTimeout(tAviso);
    tAviso = setTimeout(function () { aviso.classList.remove('is-visible'); }, 4000);
  }

  function item(it) {
    var p = A.porId[it.id];
    var li = el('li', 'item');
    var foto = el('div', 'item__foto');
    if (p.imagenes.length) {
      var img = document.createElement('img');
      img.src = p.imagenes[0]; img.alt = ''; img.width = 72; img.height = 72; img.loading = 'lazy';
      foto.appendChild(img);
    } else {
      foto.appendChild(A.sinFoto(false));
    }
    li.appendChild(foto);

    var info = el('div', 'item__info');
    info.appendChild(el('p', 'item__nombre', p.title));
    info.appendChild(el('p', 'item__unit', A.ars(p.precio) + (it.cant > 1 ? ' c/u' : '')));

    var fila = el('div', 'item__fila');
    var paso = el('div', 'paso');
    paso.setAttribute('role', 'group');
    paso.setAttribute('aria-label', 'Cantidad de ' + p.title);
    var menos = el('button', 'paso__btn', '−');
    menos.type = 'button';
    menos.setAttribute('aria-label', it.cant === 1 ? 'Quitar ' + p.title : 'Restar uno');
    menos.addEventListener('click', function () { cambiar(p.id, -1); enfocar(p.id, 'menos'); });
    var cant = el('span', 'paso__cant', String(it.cant));
    cant.setAttribute('aria-live', 'polite');
    var mas = el('button', 'paso__btn', '+');
    mas.type = 'button';
    mas.setAttribute('aria-label', 'Sumar uno');
    mas.disabled = it.cant >= MAX;
    mas.addEventListener('click', function () { cambiar(p.id, 1); enfocar(p.id, 'mas'); });
    paso.appendChild(menos); paso.appendChild(cant); paso.appendChild(mas);
    fila.appendChild(paso);
    fila.appendChild(el('p', 'item__sub', A.ars(p.precio * it.cant)));
    info.appendChild(fila);

    var q = el('button', 'item__quitar', 'Quitar');
    q.type = 'button';
    q.appendChild(el('span', 'oculto', ' ' + p.title));
    q.addEventListener('click', function () { quitar(p.id); enfocar(null); });
    info.appendChild(q);

    li.dataset.id = p.id;
    menos.dataset.rol = 'menos'; mas.dataset.rol = 'mas';
    li.appendChild(info);
    return li;
  }

  // Después de redibujar, el foco vuelve al mismo control (o al título si el ítem ya no está).
  function enfocar(id, rol) {
    var li = id && dlg.querySelector('.item[data-id="' + id + '"]');
    var b = li && li.querySelector('[data-rol="' + rol + '"]');
    if (b && !b.disabled) b.focus();
    else if (li) li.querySelector('.paso__btn').focus();
    else $('carrito-titulo').focus();
  }

  function pintar() {
    var n = unidades();
    var t = items.length ? total() : 0;
    badge.textContent = n ? String(n) : '';
    badge.hidden = !n;
    btn.setAttribute('aria-label', 'Carrito, ' + (n === 1 ? '1 producto' : n + ' productos'));
    barraInf.hidden = !n;
    document.body.classList.toggle('con-carrito', !!n);
    barraBtn.querySelector('.barra-carrito__cant').textContent = n === 1 ? '1 producto' : n + ' productos';
    barraBtn.querySelector('.barra-carrito__total').textContent = A.ars(t);

    var ul = $('carrito-lista');
    ul.textContent = '';
    items.forEach(function (it) { ul.appendChild(item(it)); });
    $('carrito-vacio').hidden = !!items.length;
    $('carrito-pie').hidden = !items.length;
    $('carrito-total').textContent = A.ars(t);
    $('carrito-cant').textContent = n ? '(' + (n === 1 ? '1 producto' : n + ' productos') + ')' : '';
    var fin = $('carrito-finalizar');
    fin.href = items.length ? A.waUrl(mensaje()) : '#';
  }

  function abrir(desde) {
    origen = desde || document.activeElement;
    clearTimeout(tAviso);
    aviso.classList.remove('is-visible');
    pintar();
    A.abrirDialogo(dlg);
    $('carrito-titulo').focus();
  }

  A.atraparFoco(dlg);
  A.alCerrar(dlg, function () {
    if (origen && document.contains(origen) && origen.offsetParent !== null) origen.focus();
    else btn.focus();
    origen = null;
  });

  $('carrito-vaciar').addEventListener('click', function () {
    if (!window.confirm('¿Vaciar el carrito?')) return;
    items = [];
    guardar();
    $('carrito-titulo').focus();
  });
  $('carrito-seguir').addEventListener('click', function () { dlg.close(); });

  document.addEventListener('aroma:agregar', function (e) {
    var p = A.porId[e.detail.id];
    if (!p || !agregar(p.id, 1)) return;
    var b = e.detail.origen;
    if (b && b.classList) {
      var txt = b.querySelector('.btn__txt');
      if (txt && !txt.dataset.orig) txt.dataset.orig = txt.textContent;
      b.classList.add('is-agregado');
      if (txt) txt.textContent = 'Agregado';
      clearTimeout(b._t);
      b._t = setTimeout(function () {
        b.classList.remove('is-agregado');
        if (txt) txt.textContent = txt.dataset.orig;
      }, 1400);
    }
    avisar(p);
  });

  // Sincroniza si el carrito cambia en otra pestaña.
  window.addEventListener('storage', function (e) {
    if (e.key === CLAVE && A.listo) { items = limpiar(leer()); pintar(); }
  });

  function iniciar() { items = limpiar(leer()); pintar(); }
  if (A.listo) iniciar(); else document.addEventListener('aroma:listo', iniciar);
})();
