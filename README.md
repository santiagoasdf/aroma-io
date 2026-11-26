# Aroma.io · Lista de precios de perfumes (borrador local)

Sitio estático (HTML + CSS + JS, sin dependencias) con las listas de precios para compartir por WhatsApp.
**Es un borrador: tiene `noindex` y `robots.txt` con `Disallow: /`. No está publicado.**

## Ver el sitio

Hay que abrirlo desde un servidor local (el navegador no deja leer el JSON si abrís `index.html` con doble clic):

```bash
cd sitio-listas
python3 -m http.server 8000
# abrir http://localhost:8000
```

## Dónde se editan los precios

Todos los precios salen de **un solo archivo**: `data/precios.json`.

Estructura: `secciones` → `grupos` → `items`. Cada item tiene:

| Campo | Qué es |
|---|---|
| `nombre`, `marca`, `tamano`, `tipo` | Lo que se muestra en la tarjeta |
| `precio` | Número entero en pesos, sin puntos ni signo (ej. `149100`). Se muestra como `$ 149.100` |
| `consultar` | `true` = muestra **Consultar** en vez del precio |
| `unisex` | `true` = muestra la etiqueta **Unisex** |
| `imagen` | Ruta a la foto en `assets/img/` |

### Cambiar un precio

Editá el número en `precio` del producto y guardá. Ejemplo:

```json
{ "id": "rabanne-fame-edp", "nombre": "Fame", "precio": 154200, "consultar": false }
```

### Marcar un producto como “Consultar”

Poné `"consultar": true` (el `precio` puede quedar o ser `null`):

```json
{ "id": "rabanne-fame-edp", "nombre": "Fame", "precio": null, "consultar": true }
```

Si un item tiene `"precio": null`, también muestra **Consultar** automáticamente.
Para volver a mostrar el precio: `"consultar": false` y un número en `precio`.

Los productos sin precio cargado muestran “Consultar”.

### Agregar, mover o quitar un producto

Copiá un item dentro de `items`, cambiá sus datos y poné la foto en `assets/img/` (formato webp, sin metadatos). Para moverlo de lista, pasalo a los `items` de otra sección. El orden del archivo es el orden en pantalla.

## Botón “Comprar ahora” y número de WhatsApp

Cada producto tiene un botón que abre `https://wa.me/<NUMERO>?text=<mensaje>` en una pestaña nueva (`target="_blank"`, `rel="noopener"`).
El mensaje es, por ejemplo: `Hola! Quiero consultar por el Carolina Herrera Good Girl Dazzling 80 ml` (codificado con `encodeURIComponent`).

El número se configura en **una sola variable**, en `js/config.js`:

```js
window.WHATSAPP_NUMERO = '5491157015906';
```

Tiene que ser **solo dígitos con código de país** (Argentina celular: `549` + código de área + número, sin `+`, espacios ni guiones).
Si se deja vacío o con un texto como `NUMERO_PENDIENTE`, el sitio muestra un cartel amarillo de **BORRADOR** arriba de todo, escribe un aviso en la consola del navegador y los botones no abren un chat real. Con un número válido el cartel no aparece.
En `js/config.js` también se pueden cambiar el texto del botón (`BOTON_TEXTO`) y el mensaje (`MENSAJE_WHATSAPP`, `{producto}` se reemplaza por marca + nombre + tamaño).

## Estructura

```
index.html          página
404.html            página de error (GitHub Pages)
.nojekyll           evita que GitHub Pages procese el sitio con Jekyll
css/styles.css      estilos
js/config.js        número de WhatsApp y textos del botón
js/app.js           arma las listas desde el JSON
data/precios.json   precios y productos (único archivo de datos)
assets/logo.svg      logo Aroma.io
assets/favicon.svg, favicon-32.png, apple-touch-icon.png   íconos del sitio
assets/img/         fotos de producto (webp, sin metadatos)
assets/fonts/       tipografías
robots.txt          Disallow: /
```

## Publicar en GitHub Pages

Todas las rutas del sitio son relativas, así que funciona igual desde `https://<usuario>.github.io/<repo>/`.

1. Crear un repositorio en GitHub (el sitio es estático: no hace falta ningún build).
2. Desde esta carpeta, conectar y subir la rama `main`:
   ```bash
   git remote add origin https://github.com/<usuario>/<repo>.git
   git push -u origin main
   ```
3. En GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, rama `main`, carpeta `/ (root)` → Save.
4. Esperar un par de minutos y abrir `https://<usuario>.github.io/<repo>/`. Probar que cargan los precios, las fotos y los botones de WhatsApp.
5. Para actualizar precios: editar `data/precios.json`, hacer commit y `git push`. Pages se actualiza solo.

### Indexación (noindex)

Por ahora el sitio es un borrador: `index.html` y `404.html` llevan `<meta name="robots" content="noindex, nofollow">` y hay un `robots.txt` con `Disallow: /`.
Ojo: en un sitio de proyecto de GitHub Pages el `robots.txt` no se lee (los buscadores solo lo leen en la raíz del dominio), así que lo que realmente evita la indexación es el `noindex` del HTML.
**Sacar el `noindex` y el `robots.txt` es una decisión para cuando el sitio salga en vivo.** Hasta entonces, no tocarlos.
