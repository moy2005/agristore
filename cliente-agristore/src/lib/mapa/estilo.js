// Pinta un estilo de mapa con los verdes de la tienda, según de qué trata cada capa
const RELLENOS = {
  water: '#a9d3cb',
  park: '#bcd9b4',
  landcover: '#c9dfc6',
  building: '#e3ebdc',
  landuse: '#eaf1e4',
};

const colorDeCalle = (id) => {
  if (!id.includes('casing')) return '#ffffff';
  return /motorway|major|trunk/.test(id) ? '#b9cdbf' : '#d3e0d2';
};

function pintura({ id, type, 'source-layer': capa }) {
  if (type === 'background') return { 'background-color': '#f4f7f0' };
  if (type === 'fill' && RELLENOS[capa]) return { 'fill-color': RELLENOS[capa], 'fill-opacity': 1 };
  if (type === 'line' && capa === 'waterway') return { 'line-color': RELLENOS.water };
  if (type === 'line' && capa === 'transportation') return { 'line-color': colorDeCalle(id.toLowerCase()) };
  if (type === 'symbol') return { 'text-color': '#35543f', 'text-halo-color': '#f8faf5', 'text-opacity': 1 };
  return {};
}

// Los nombres, en español cuando existen («Ciudad de México» y no «Mexico City»)
const conNombres = ({ layout }) =>
  JSON.stringify(layout?.['text-field'] ?? '').includes('name') ? { ...layout, 'text-field': ['coalesce', ['get', 'name:es'], ['get', 'name']] } : layout;

export const conColoresDeLaTienda = (estilo) => ({
  ...estilo,
  layers: estilo.layers.map((capa) => ({ ...capa, ...(capa.layout && { layout: conNombres(capa) }), paint: { ...capa.paint, ...pintura(capa) } })),
});
