// Curvas y mezclas que usan las animaciones dibujadas
export const limitar = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const mezclar = (a, b, k) => a + (b - a) * k;
export const lineal = (x) => x;
export const frena = (x) => 1 - Math.pow(1 - x, 4);
export const suaviza = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

// Avance de 0 a 1 de un tramo que empieza en `inicio` y dura `duracion`
export const tramo = (t, inicio, duracion, curva = frena) => curva(limitar((t - inicio) / duracion));

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mezclarColor = (a, b, k, opacidad = 1) => {
  const [de, hasta] = [rgb(a), rgb(b)];
  return `rgba(${de.map((v, i) => Math.round(mezclar(v, hasta[i], k))).join()},${opacidad})`;
};
