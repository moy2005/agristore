// Medidas del cuadro de una categoría en el inicio
export const PROPORCION = 400 / 280;

const entre = (n, min, max) => Math.min(max, Math.max(min, n));

// Parte de la foto que queda dentro del marco, en fracciones de su ancho y alto.
// `zoom` 1 es lo más que cabe; `cx` y `cy` son el centro elegido.
export const calcularRecorte = ({ ancho, alto, zoom, cx, cy }) => {
  const foto = ancho / alto;
  const w = Math.min(1, PROPORCION / foto) / zoom;
  const h = Math.min(1, foto / PROPORCION) / zoom;
  return { x: entre(cx - w / 2, 0, 1 - w), y: entre(cy - h / 2, 0, 1 - h), w, h };
};

// Coloca la foto completa de modo que esa parte llene justo su contenedor
export const estiloDeRecorte = ({ x, y, w, h }) => ({ width: `${100 / w}%`, height: `${100 / h}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` });
