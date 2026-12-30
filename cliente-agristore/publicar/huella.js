// Resume en un texto corto lo que el servidor muestra al público. El build lo guarda en /catalogo.txt y
// la función programada (netlify/functions/actualizar.js) lo compara para saber si hay algo que publicar.
const POR_LISTADO = 100; // tope del API
const TEXTOS = ['categories', 'misiones', 'visiones', 'faqs', 'politicas', 'ubicaciones', 'redes-sociales'];

// Cambian sin que cambie la página: fechas internas y cuántas piezas quedan (solo importa si hay)
const sinRuido = (clave, valor) => {
  if (['createdAt', 'updatedAt', '__v', 'user'].includes(clave)) return undefined;
  return clave === 'stock' ? valor > 0 : valor;
};

// `pedir` es fetch con la dirección del sitio ya puesta
export async function huellaDelCatalogo(pedir) {
  const leer = async (ruta) => {
    const respuesta = await pedir(ruta);
    if (!respuesta.ok) throw new Error(`${ruta} respondió ${respuesta.status}`);
    return { datos: await respuesta.json(), total: Number(respuesta.headers.get('X-Total-Count')) };
  };
  const pagina = (n) => leer(`/api/products?sort=nombre&page=${n}&limit=${POR_LISTADO}`);

  const [primera, ...textos] = await Promise.all([pagina(1), ...TEXTOS.map((texto) => leer(`/api/${texto}`))]);
  const demas = await Promise.all(Array.from({ length: Math.ceil(primera.total / POR_LISTADO) - 1 }, (_, i) => pagina(i + 2)));
  const todo = JSON.stringify([primera, ...demas, ...textos].map((r) => r.datos), sinRuido);
  const resumen = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(todo));
  return Buffer.from(resumen).toString('hex');
}
