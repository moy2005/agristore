// Cómo se escriben los meses, el dinero y los avances en los reportes: en pantalla, en el PDF y en el Excel

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

const partes = (clave) => clave.split('-').map(Number);

export const conMayuscula = (texto) => texto[0].toUpperCase() + texto.slice(1);

// '2026-12' → «diciembre», «dic», «D»
export const mesLargo = (clave) => MESES[partes(clave)[1] - 1];
export const mesCorto = (clave) => mesLargo(clave).slice(0, 3);
export const mesMini = (clave) => mesLargo(clave)[0].toUpperCase();
export const anioDeMes = (clave) => partes(clave)[0];

// '2026-12-22' → «22 de diciembre»
const diaLargo = (fecha) => `${partes(fecha)[2]} de ${mesLargo(fecha)}`;
export const rangoDeFechas = ({ desde, hasta }, conAnio = true) => {
  const [a, b] = [anioDeMes(desde), anioDeMes(hasta)];
  return `${diaLargo(desde)}${a === b ? '' : ` de ${a}`} al ${diaLargo(hasta)}${conAnio || a !== b ? ` de ${b}` : ''}`;
};

export const nombreDePeriodo = (clave) => (clave === '12m' ? 'Últimos 12 meses' : `Todo ${clave}`);
// Para seguir a otra palabra: «en 2026», «en los últimos 12 meses»
export const enPeriodo = (clave) => (clave === '12m' ? 'en los últimos 12 meses' : `en ${clave}`);

const enteros = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 0 });
export const numero = (n) => enteros.format(n);
export const pesos = (n) => `$${enteros.format(Math.round(n))}`;

// Sobre una gráfica: $450, $18.7k, $1.2M
export const pesosCortos = (n) => {
  if (n < 1000) return pesos(n);
  return n < 999_950 ? `$${(n / 1000).toFixed(1)}k` : `$${(n / 1_000_000).toFixed(1)}M`;
};

export const plural = (n, uno, varios) => `${numero(n)} ${n === 1 ? uno : varios}`;

// Cambio en por ciento entero; sin base con qué comparar no hay cambio que decir
export const cambio = (ahora, antes) => (antes > 0 ? Math.round((ahora / antes - 1) * 100) : null);
export const conSigno = (n) => `${n > 0 ? '+' : ''}${n}%`;

const fechaCorta = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Mexico_City' });
export const formatoCorto = (fecha) => fechaCorta.format(new Date(fecha));
