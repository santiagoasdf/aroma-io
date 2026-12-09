// Configuración editable del sitio.
// WHATSAPP_NUMERO: número de WhatsApp que recibe los pedidos, SOLO dígitos, con código de país
// (para Argentina celular: 549 + código de área + número, sin +, espacios ni guiones).
// Si se deja vacío o con un valor que no sean solo dígitos (ej. 'NUMERO_PENDIENTE'), el sitio muestra un cartel de BORRADOR
// y los botones no van a funcionar.
window.WHATSAPP_NUMERO = '5491157015906';

// Mensaje para los productos sin precio ("Consultar"). {producto} se reemplaza por el título del producto.
window.MENSAJE_WHATSAPP = 'Hola! Quiero consultar por el {producto}';

// Primera línea del pedido que se arma desde el carrito.
window.MENSAJE_PEDIDO = 'Hola! Quiero hacer este pedido:';
