// Qué puede llevar un reporte exportado y qué eligió la persona

export const SECCIONES = [
  { clave: 'resumen', nombre: 'Resumen', partes: ['grafica', 'tabla'] },
  { clave: 'categorias', nombre: 'Ventas por mes y categoría', partes: ['grafica', 'tabla'] },
  { clave: 'horario', nombre: 'Cuándo compran', partes: ['grafica'] },
  { clave: 'meses', nombre: 'Mes por mes', partes: ['grafica', 'tabla'] },
  { clave: 'productos', nombre: 'Productos más vendidos', partes: ['grafica', 'tabla'] },
  { clave: 'clientes', nombre: 'Clientes', partes: ['tabla'] },
  { clave: 'inventario', nombre: 'Inventario', partes: ['tabla'] },
];

export const PREDEFINIDAS = { todo: ['grafica', 'tabla'], graficas: ['grafica'], tablas: ['tabla'] };

// { resumen: ['grafica', 'tabla'], … }
export const elegir = (cual) => Object.fromEntries(SECCIONES.map(({ clave, partes }) => [clave, partes.filter((p) => PREDEFINIDAS[cual].includes(p))]));

const iguales = (a, b) => SECCIONES.every(({ clave }) => a[clave].join() === b[clave].join());
export const cualEs = (incluye) => Object.keys(PREDEFINIDAS).find((cual) => iguales(elegir(cual), incluye));

export const alternarParte = (incluye, { clave, partes }, parte) => ({
  ...incluye,
  [clave]: partes.filter((p) => (p === parte ? !incluye[clave].includes(p) : incluye[clave].includes(p))),
});

export const alternarSeccion = (incluye, { clave, partes }) => ({ ...incluye, [clave]: incluye[clave].length ? [] : partes });

export const nombreDeArchivo = ({ clave, desde, hasta }) => `AgriStore-ventas-${clave === '12m' ? `${desde.slice(0, 7)}-a-${hasta.slice(0, 7)}` : clave}`;

// Sin sus nombres, para compartir el reporte fuera
export const sinNombres = (clientes) => clientes.map((c, i) => ({ ...c, id: null, nombre: `Cliente ${i + 1}` }));
