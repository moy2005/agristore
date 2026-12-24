import { mezclar } from './linea';

const RAMPA = ['#eef5ec', '#a8d596', '#55ab45', '#1c7c3f'];

// Fondo según el valor y la tinta que se lee sobre él. El verde medio se salta: ahí ni el texto claro
// ni el oscuro contrastan lo suficiente.
export function tinte(valor, maximo) {
  const lineal = maximo > 0 ? (valor / maximo) ** 0.75 * 3 : 0;
  const t = lineal < 2.2 ? lineal : 2.72 + (lineal - 2.2) * 0.35;
  const i = Math.min(2, Math.floor(t));
  return { background: mezclar(RAMPA[i], RAMPA[i + 1], t - i), color: t > 2.5 ? '#ffffff' : '#12291d' };
}
