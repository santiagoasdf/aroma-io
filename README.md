# Aroma.io · Tienda de perfumes (borrador local)

Sitio estático (HTML + CSS + JS, sin dependencias ni build) con el catálogo de perfumes, carrito y pedido por WhatsApp.
**Es un borrador: tiene `noindex` y `robots.txt` con `Disallow: /`.**

## Ver el sitio

Hay que abrirlo desde un servidor local (el navegador no deja leer el JSON si abrís `index.html` con doble clic):

```bash
python3 -m http.server 8000
# o: npx http-server -p 8000 -c-1 .
# abrir http://localhost:8000
```

## Cómo funciona la tienda

- **Secciones separadas:** Mujer, Hombre, Árabes y Body mists (Victoria's Secret). Hombre y mujer nunca se mezclan.
- **Buscador y filtros:** texto libre (nombre, marca, tamaño), marca, tamaño en ml, rango de precio y orden.
- **Detalle de producto:** al tocar una tarjeta se abre una ventana con galería de fotos, la descripción tal cual está en el JSON, características (marca, tamaño, concentración EDP/EDT que sale del título) y el botón para agregar.
- **Carrito:** se guarda en el navegador (`localStorage`, clave `aroma-carrito-v1`). “Finalizar por WhatsApp” abre `wa.me` con la lista de ítems, cantidades, subtotales y total. No hay pagos ni backend.
- **Productos “Consultar”:** no se pueden agregar al carrito; muestran un botón “Consultar por WhatsApp” con el mensaje precargado.

## Dónde se editan los productos y precios

Todo sale de **un solo archivo**: `data/productos.json` (reemplaza al viejo `data/precios.json`, que se eliminó).
Es una lista de productos; cada uno tiene:

| Campo | Qué es |
|---|---|
| `id` | Identificador único (también es el nombre de la carpeta de fotos) |
| `section` | `designer`, `arabes` o `bodymist` |
| `gender` | `mujer` u `hombre` (en `designer` define si va a Mujer u Hombre); `null` en árabes |
| `name` | Nombre con marca (la marca se reconoce al principio: Carolina Herrera, Rabanne, Nina Ricci, etc.) |
| `title` | Título completo: se usa en el detalle, en el carrito y en el mensaje de WhatsApp |
| `price` | Número entero en pesos, sin puntos ni signo (ej. `149100`). `null` = “Consultar” |
| `consultar` | `true` = muestra **Consultar** en vez del precio y no se puede agregar al carrito |
| `description` | Texto del detalle (cada salto de línea es un párrafo) |
| `images` | Rutas `img/<id>/N.jpg`; el sitio las busca en `assets/img/productos/<id>/N.jpg`. La primera es la de la tarjeta. Lista vacía = silueta “Foto a confirmar” |
| `sizeMl` | Tamaño en ml (para el filtro de tamaño) |

### Cambiar un precio

Editá el número en `price` y guardá. Para pasar un producto a “Consultar”: `"price": null, "consultar": true`.

### Agregar un producto

Copiá un objeto, cambiá sus datos y poné las fotos en `assets/img/productos/<id>/1.jpg`, `2.jpg`, … (JPG de ~900 px, sin metadatos).
Si la marca es nueva, agregala a la lista `MARCAS` al principio de `js/tienda.js` (si no, se muestra el título completo sin marca).

## Número de WhatsApp y mensajes

Se configuran en `js/config.js`:

```js
window.WHATSAPP_NUMERO = '5491157015906';                          // solo dígitos, con código de país
window.MENSAJE_WHATSAPP = 'Hola! Quiero consultar por el {producto}'; // productos "Consultar"
window.MENSAJE_PEDIDO = 'Hola! Quiero hacer este pedido:';           // primera línea del pedido del carrito
```

Si el número queda vacío o no son solo dígitos, el sitio muestra un cartel amarillo de **BORRADOR** y avisa en la consola.

## Estructura

```
index.html          página de la tienda
404.html            página de error (GitHub Pages)
.nojekyll           evita que GitHub Pages procese el sitio con Jekyll
css/styles.css      estilos (mobile-first; temas A/B/C por variables, ?tema=b o ?tema=c)
js/config.js        número de WhatsApp y mensajes
js/tienda.js        carga productos.json, arma secciones, tarjetas, buscador y filtros
js/modal.js         ventana de detalle de producto (galería, descripción, características)
js/carrito.js       carrito (localStorage) y pedido por WhatsApp
data/productos.json productos y precios (único archivo de datos)
assets/img/productos/<id>/N.jpg   fotos de producto que usa la tienda
assets/img/*.webp   fotos de la versión anterior (lista de precios); la tienda ya no las usa
assets/fonts/       tipografías (Montserrat)
robots.txt          Disallow: /
```

## Publicar en GitHub Pages

Todas las rutas son relativas, así que funciona igual desde `https://<usuario>.github.io/<repo>/`.
Para actualizar: editar, hacer commit y `git push` a la rama publicada; Pages se actualiza solo.

### Indexación (noindex)

`index.html` y `404.html` llevan `<meta name="robots" content="noindex, nofollow">` y hay un `robots.txt` con `Disallow: /`.
Ojo: en un sitio de proyecto de GitHub Pages el `robots.txt` no se lee (los buscadores solo lo leen en la raíz del dominio), así que lo que realmente evita la indexación es el `noindex` del HTML.
**Sacar el `noindex` y el `robots.txt` es una decisión para cuando el sitio salga en vivo.** Hasta entonces, no tocarlos.
