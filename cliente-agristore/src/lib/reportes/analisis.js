// Lo que se deduce de las cifras del servidor: el mejor mes, cuándo compran, qué conviene surtir

import { anioDeMes, DIAS } from './textos';

const suma = (lista) => lista.reduce((a, b) => a + b, 0);
const indiceMayor = (lista) => lista.indexOf(Math.max(...lista));

const FRANJAS = [
  [0, 9],
  [9, 12],
  [12, 15],
  [15, 18],
  [18, 21],
  [21, 24],
];

export function analizar({ meses, periodo, horario, productos, clientes, totales, diasDeRitmo, pocas }) {
  const franjas = FRANJAS.map(([de, a]) => ({ nombre: `${de} a ${a}`, pedidos: suma(horario.horas.slice(de, a)) }));
  const mejorMes = indiceMayor(meses.map((m) => m.ingresos));
  const vendidos = productos.filter((p) => p.piezas > 0);
  const enVenta = productos.filter((p) => p.existencias !== null);
  const inventario = enVenta.map((p) => ({ ...p, alcanza: p.recientes ? Math.floor(p.existencias / (p.recientes / diasDeRitmo)) : null }));

  return {
    mejorMes,
    mejorDia: { nombre: DIAS[indiceMayor(horario.dias)], pedidos: Math.max(...horario.dias) },
    franjas,
    mejorFranja: franjas[indiceMayor(franjas.map((f) => f.pedidos))],
    vendidos,
    enVenta: enVenta.length,
    // Qué parte de lo vendido viene de los primeros n productos
    parteDe: (n) => Math.round((suma(vendidos.slice(0, n).map((p) => p.ingresos)) / (suma(vendidos.map((p) => p.ingresos)) || 1)) * 100),
    parteDeClientes: (n) => Math.round((suma(clientes.slice(0, n).map((c) => c.total)) / (totales.ingresos || 1)) * 100),
    inventario: {
      // Primero lo que se acaba antes; lo que no se vende, al final
      porSurtir: inventario.filter((p) => p.alcanza !== null || p.existencias <= pocas).sort((a, b) => (a.alcanza ?? Infinity) - (b.alcanza ?? Infinity) || a.existencias - b.existencias),
      sinVentas: inventario.filter((p) => p.alcanza === null && p.existencias > 0).sort((a, b) => b.precio * b.existencias - a.precio * a.existencias),
      todos: [...inventario].sort((a, b) => a.existencias - b.existencias || a.nombre.localeCompare(b.nombre, 'es')),
      agotandose: inventario.filter((p) => p.existencias <= pocas).length,
      valor: suma(enVenta.map((p) => p.precio * p.existencias)),
      piezas: suma(enVenta.map((p) => p.existencias)),
    },
    notas: notasDeMeses(meses, periodo),
  };
}

// Debajo de los meses: el año donde cambia y «en curso» en el que no ha terminado
export function notasDeMeses(meses, { clave, enCurso }) {
  const notas = {};
  if (clave === '12m') {
    meses.forEach(({ mes }, i) => {
      if (i === 0 || mes.endsWith('-01')) notas[i] = anioDeMes(mes);
    });
  }
  if (enCurso) notas[meses.length - 1] = 'en curso';
  return notas;
}

const MAX_DIAS = 365;
export const textoAlcanza = ({ existencias, alcanza }) => {
  if (existencias === 0) return '0 días';
  if (alcanza === null) return 'Sin ventas recientes';
  if (alcanza > MAX_DIAS) return 'Más de un año';
  return alcanza === 1 ? '1 día' : `${alcanza} días`;
};
export const URGE_DIAS = 30;
