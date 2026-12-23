// Los filtros del catálogo viven en la dirección: se comparten y el botón Atrás funciona.

export const POR_PAGINA = 12;
const CLAVES = ['q', 'category', 'minPrice', 'maxPrice', 'inStock', 'onSale'];

export const ORDENES = [
  ['recientes', 'Más recientes'],
  ['precio_asc', 'Menor precio'],
  ['precio_desc', 'Mayor precio'],
  ['mejor_valorados', 'Mejor valorados'],
  ['nombre', 'Nombre, A a Z'],
];

// Solo lo que el API entiende: una dirección escrita a mano no debe romper el catálogo
const VALIDOS = {
  q: (v) => v.trim().slice(0, 100),
  category: (v) => (/^[a-f\d]{24}$/i.test(v) ? v : ''),
  minPrice: (v) => (Number(v) > 0 ? String(Number(v)) : ''),
  maxPrice: (v) => (Number(v) > 0 ? String(Number(v)) : ''),
  inStock: (v) => (v === 'true' ? v : ''),
  onSale: (v) => (v === 'true' ? v : ''),
};

export const leerFiltros = (params) => {
  const filtros = {};
  for (const clave of CLAVES) {
    const valor = VALIDOS[clave](params.get(clave) ?? '');
    if (valor) filtros[clave] = valor;
  }
  return filtros;
};

export const leerOrden = (params) => {
  const sort = params.get('sort');
  return ORDENES.some(([valor]) => valor === sort) ? sort : undefined;
};

export const leerPagina = (params) => Math.max(1, Math.trunc(Number(params.get('page'))) || 1);

// Los parámetros con esos cambios. Al cambiar un filtro se vuelve a la primera página
export const conCambios = (params, cambios) => {
  const nuevos = new URLSearchParams(params);
  nuevos.delete('page');
  for (const [clave, valor] of Object.entries(cambios)) {
    if (valor) nuevos.set(clave, valor);
    else nuevos.delete(clave);
  }
  return nuevos;
};
