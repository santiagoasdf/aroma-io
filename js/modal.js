/* Detalle de producto en ventana emergente: galería, descripción tal cual de productos.json,
   características (marca, tamaño, concentración), precio y botón para agregar. */
(function () {
  'use strict';
  var A = window.Aroma;
  if (!A) return;
  var el = A.el;
  var dlg = document.getElementById('detalle');
  var cont = document.getElementById('detalle-contenido');
  var origen = null;

  // ---------- Foco atrapado (además del comportamiento nativo de <dialog>) ----------
  A.atraparFoco = function (d) {
    d.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var f = [].filter.call(d.querySelectorAll('a[href], button:not([disabled]), input, select, [tabindex]:not([tabindex="-1"])'), function (x) {
        return x.offsetParent !== null || x === document.activeElement;
      });
      if (!f.length) return;
      var primero = f[0], ultimo = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === primero || !d.contains(document.activeElement))) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    });
    // Clic en el fondo oscuro cierra.
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  };
  A.abrirDialogo = function (d) {
    document.documentElement.classList.add('con-dialogo');
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
  };
  A.alCerrar = function (d, fn) {
    d.addEventListener('close', function () {
      if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('con-dialogo');
      fn();
    });
  };

  A.atraparFoco(dlg);
  A.alCerrar(dlg, function () {
    if (origen && document.contains(origen)) origen.focus();
    origen = null;
  });

  // ---------- Galería ----------
  function galeria(p) {
    var g = el('div', 'galeria');
    if (!p.imagenes.length) {
      g.appendChild(A.sinFoto(true));
      return g;
    }
    var pista = el('div', 'galeria__pista');
    pista.tabIndex = -1;
    p.imagenes.forEach(function (src, i) {
      var fig = el('div', 'galeria__foto');
      var img = document.createElement('img');
      img.src = src;
      img.width = 675; img.height = 900;
      img.alt = p.title + (p.imagenes.length > 1 ? ' (foto ' + (i + 1) + ' de ' + p.imagenes.length + ')' : '');
      img.decoding = 'async';
      if (i > 0) img.loading = 'lazy';
      fig.appendChild(img);
      pista.appendChild(fig);
    });
    g.appendChild(pista);
    if (p.imagenes.length < 2) return g;

    var cuenta = el('p', 'galeria__cuenta', '1 / ' + p.imagenes.length);
    cuenta.setAttribute('aria-hidden', 'true');
    g.appendChild(cuenta);

    function ir(i) {
      i = Math.max(0, Math.min(p.imagenes.length - 1, i));
      var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      pista.scrollTo({ left: i * pista.clientWidth, behavior: reducido ? 'auto' : 'smooth' });
    }
    function actual() { return Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth)); }

    var prev = el('button', 'galeria__flecha galeria__flecha--prev');
    prev.type = 'button'; prev.setAttribute('aria-label', 'Foto anterior');
    prev.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="m14.5 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var next = el('button', 'galeria__flecha galeria__flecha--next');
    next.type = 'button'; next.setAttribute('aria-label', 'Foto siguiente');
    next.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="m9.5 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    prev.addEventListener('click', function () { ir(actual() - 1); });
    next.addEventListener('click', function () { ir(actual() + 1); });
    g.appendChild(prev);
    g.appendChild(next);

    var minis = el('div', 'galeria__minis');
    var botones = p.imagenes.map(function (src, i) {
      var b = el('button', 'galeria__mini');
      b.type = 'button';
      b.setAttribute('aria-label', 'Ver foto ' + (i + 1) + ' de ' + p.imagenes.length);
      var im = document.createElement('img');
      im.src = src; im.alt = ''; im.width = 64; im.height = 64; im.loading = 'lazy';
      b.appendChild(im);
      b.addEventListener('click', function () { ir(i); });
      minis.appendChild(b);
      return b;
    });
    g.appendChild(minis);

    function marcar() {
      var i = actual();
      cuenta.textContent = (i + 1) + ' / ' + p.imagenes.length;
      botones.forEach(function (b, k) { b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
      prev.disabled = i === 0;
      next.disabled = i === p.imagenes.length - 1;
    }
    var t;
    pista.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(marcar, 60); }, { passive: true });
    pista.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); ir(actual() - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(actual() + 1); }
    });
    marcar();
    return g;
  }

  // ---------- Contenido ----------
  function seccionTitulo(id) {
    for (var i = 0; i < A.secciones.length; i++) if (A.secciones[i].id === id) return A.secciones[i].titulo;
    return '';
  }

  function render(p) {
    cont.textContent = '';
    cont.appendChild(galeria(p));

    var info = el('div', 'detalle__info');
    var sup = el('p', 'detalle__sup');
    if (p.marca) sup.appendChild(el('span', 'detalle__marca', p.marca));
    sup.appendChild(el('span', 'detalle__seccion', seccionTitulo(p.seccion)));
    info.appendChild(sup);
    var h = el('h2', 'detalle__titulo', p.title);
    h.id = 'detalle-titulo';
    info.appendChild(h);

    var compra = el('div', 'detalle__compra');
    var precio = el('p', 'detalle__precio' + (p.consultar ? ' detalle__precio--consultar' : ''), p.consultar ? 'Consultar' : A.ars(p.precio));
    compra.appendChild(precio);
    if (p.consultar) {
      var a = el('a', 'btn btn--wa btn--grande');
      a.href = A.waConsulta(p);
      a.target = '_blank'; a.rel = 'noopener';
      a.appendChild(A.iconoWa(20));
      a.appendChild(el('span', null, 'Consultar por WhatsApp'));
      compra.appendChild(a);
    } else {
      var b = el('button', 'btn btn--agregar btn--grande');
      b.type = 'button';
      b.dataset.agregar = p.id;
      b.appendChild(A.svg(A.D_MAS, 20));
      b.appendChild(el('span', 'btn__txt', 'Agregar al carrito'));
      b.addEventListener('click', function () { A.agregar(p.id, b); });
      compra.appendChild(b);
    }
    info.appendChild(compra);

    var carac = [];
    if (p.marca) carac.push(['Marca', p.marca]);
    if (p.ml) carac.push(['Tamaño', p.ml + ' ml']);
    if (p.conc) carac.push(['Concentración', p.conc.largo + (p.conc.corto !== p.conc.largo && /^ED/.test(p.conc.corto) ? ' (' + p.conc.corto.split(' ')[0] + ')' : '')]);
    if (carac.length) {
      info.appendChild(el('h3', 'detalle__sub', 'Características'));
      var dl = el('dl', 'detalle__carac');
      carac.forEach(function (c) {
        var fila = el('div');
        fila.appendChild(el('dt', null, c[0]));
        fila.appendChild(el('dd', null, c[1]));
        dl.appendChild(fila);
      });
      info.appendChild(dl);
    }

    if (p.descripcion) {
      info.appendChild(el('h3', 'detalle__sub', 'Descripción'));
      var desc = el('div', 'detalle__desc');
      p.descripcion.split(/\n+/).forEach(function (linea) {
        if (linea.trim()) desc.appendChild(el('p', null, linea.trim()));
      });
      info.appendChild(desc);
    }

    info.appendChild(el('p', 'detalle__nota', 'Coordinamos el envío por WhatsApp.'));
    cont.appendChild(info);
  }

  document.addEventListener('aroma:abrir', function (e) {
    var p = A.porId[e.detail.id];
    if (!p) return;
    origen = e.detail.origen || document.activeElement;
    render(p);
    A.abrirDialogo(dlg);
    cont.scrollTop = 0;
    var info = cont.querySelector('.detalle__info');
    if (info) info.scrollTop = 0;
    dlg.querySelector('.detalle__cerrar').focus();
  });
})();
