export const MAXIMO_EN_INICIO = 8;

// Una categoría sin productos no llevaría a nada: aparece sola cuando tenga el primero
export const conProductos = (categorias) => categorias.filter((c) => c.productos > 0);

// Categorías que la administración eligió para el inicio, en su orden
export const categoriasDeInicio = (categorias) => {
  const visibles = conProductos(categorias);
  const elegidas = visibles.filter((c) => c.featured);
  return (elegidas.length ? elegidas : visibles).slice(0, MAXIMO_EN_INICIO);
};
