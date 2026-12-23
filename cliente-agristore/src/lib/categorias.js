export const MAXIMO_EN_INICIO = 8;

// Categorías que la administración eligió para el inicio, en su orden
export const categoriasDeInicio = (categorias) => {
  const elegidas = categorias.filter((c) => c.featured);
  return (elegidas.length ? elegidas : categorias).slice(0, MAXIMO_EN_INICIO);
};
