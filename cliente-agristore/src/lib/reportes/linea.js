// Trazo de las gráficas de línea con volumen: se leen de frente, como una gráfica normal, y la cinta,
// el piso y la sombra les dan cuerpo. Aquí van las medidas y los colores; el dibujo, en LineaVolumen.jsx.

export const TONOS = {
  verde: { luz: '#8fd45c', medio: '#4ea62f', sombra: '#227a34', canto: '#1c7c3f' },
  bosque: { luz: '#3f9a5f', medio: '#1c6b40', sombra: '#0f4a2d', canto: '#0f3d2a' },
  lima: { luz: '#d9f49a', medio: '#bfe567', sombra: '#93c23f', canto: '#658c1f' },
  hoja: { luz: '#a3dd70', medio: '#68bb38', sombra: '#3f9430', canto: '#3c8f2c' },
};

// Las categorías que se comparan ocupan siempre el mismo lugar y, con él, el mismo color
export const TONOS_COMPARAR = ['bosque', 'lima', 'hoja'];

const canales = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

export const mezclar = (a, b, t) => {
  const fin = canales(b);
  return `#${canales(a)
    .map((x, k) =>
      Math.round(x + (fin[k] - x) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

export const r1 = (n) => Math.round(n * 10) / 10;

// Curva suave que pasa por los puntos sin inventar picos ni bajar de cero entre ellos (cúbica monótona)
export function curva(puntos, finura) {
  const n = puntos.length;
  if (n < 2) return puntos;
  const pendientes = puntos.slice(1).map(([x, y], i) => (y - puntos[i][1]) / (x - puntos[i][0]));
  const tangentes = puntos.map((_, i) => {
    if (i === 0) return pendientes[0];
    if (i === n - 1) return pendientes[n - 2];
    const [a, b] = [pendientes[i - 1], pendientes[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  const trazo = [];
  for (let i = 0; i < n - 1; i++) {
    const [x, y] = puntos[i];
    const h = puntos[i + 1][0] - x;
    for (let k = 0; k < finura; k++) {
      const t = k / finura;
      const t2 = t * t;
      const t3 = t2 * t;
      trazo.push([
        x + h * t,
        (2 * t3 - 3 * t2 + 1) * y + (t3 - 2 * t2 + t) * h * tangentes[i] + (3 * t2 - 2 * t3) * puntos[i + 1][1] + (t3 - t2) * h * tangentes[i + 1],
      ]);
    }
  }
  return [...trazo, puntos[n - 1]];
}

const FORMA = { margen: [46, 48, 78, 44], fondo: [20, -32], grueso: 12, punto: 9, letra: 18, fino: 14 };

// De datos a píxeles. `fondo` es cuánto se corre lo que está atrás; `derecha`, el espacio para los nombres
export function escala({ ancho, alto, cuantos, maximo, forma, derecha = 0, arriba = 0 }) {
  const f = { ...FORMA, ...forma };
  const [mt, mr, mb, ml] = f.margen;
  const x0 = ml;
  const x1 = Math.max(x0 + 1, ancho - mr - f.fondo[0] - derecha);
  const y1 = alto - mb;
  const y0 = mt + arriba - f.fondo[1];
  const tope = maximo || 1;
  return {
    ...f,
    ancho,
    alto,
    cuantos,
    x0,
    x1,
    y0,
    y1,
    x: (i) => (cuantos > 1 ? x0 + ((x1 - x0) * i) / (cuantos - 1) : (x0 + x1) / 2),
    y: (v) => y1 - ((y1 - y0) * v) / tope,
    // Un punto del plano, corrido hacia atrás según su profundidad
    en: (x, y, z = 0) => `${r1(x + f.fondo[0] * z)},${r1(y + f.fondo[1] * z)}`,
  };
}
