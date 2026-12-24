// Fechas y horas como las diría una persona: «Hoy, 11:08», «desde ayer a las 18:10»

const MIN = 60_000;
const HORA = 60 * MIN;

const soloHora = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const soloDia = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' });

const mesYAnio = new Intl.DateTimeFormat('es-MX', { month: 'long', year: 'numeric' });
// «noviembre de 2026»
export const formatoMes = (fecha) => mesYAnio.format(new Date(fecha));

export const inicioDelDia = (fecha = new Date()) => new Date(new Date(fecha).setHours(0, 0, 0, 0));

// 0 si es hoy, 1 si fue ayer… (se redondea porque un día con cambio de horario no dura 24 h)
const diasAtras = (fecha) => Math.round((inicioDelDia() - inicioDelDia(fecha)) / (24 * HORA));

export const formatoHora = (fecha) => soloHora.format(new Date(fecha));

export const formatoDiaMes = (fecha) => {
  const f = new Date(fecha);
  const dia = soloDia.format(f);
  return f.getFullYear() === new Date().getFullYear() ? dia : `${dia} de ${f.getFullYear()}`;
};

// «Hoy», «Ayer», «3 de diciembre»
export const formatoDia = (fecha) => ['Hoy', 'Ayer'][diasAtras(fecha)] ?? formatoDiaMes(fecha);

export const formatoDiaHora = (fecha) => `${formatoDia(fecha)}, ${formatoHora(fecha)}`;

// Título de un grupo de días: «Hoy, 22 de diciembre»
export const tituloDelDia = (fecha) => {
  const cerca = ['Hoy', 'Ayer'][diasAtras(fecha)];
  return cerca ? `${cerca}, ${formatoDiaMes(fecha)}` : formatoDiaMes(fecha);
};

const contar = (n, uno, varios) => (n === 1 ? `1 ${uno}` : `${n} ${varios}`);

const duracion = (ms) => {
  if (ms < MIN) return `${Math.max(1, Math.round(ms / 1000))} s`;
  if (ms < HORA) return contar(Math.floor(ms / MIN), 'minuto', 'minutos');
  return contar(Math.floor(ms / HORA), 'hora', 'horas');
};

export const haceCuanto = (ms) => `hace ${duracion(ms)}`;

// Para seguir a «de» o «desde»: «las 12:26», «ayer a las 18:10», «el 3 de diciembre»
export const momento = (fecha) => {
  const dias = diasAtras(fecha);
  if (dias === 0) return `las ${formatoHora(fecha)}`;
  return dias === 1 ? `ayer a las ${formatoHora(fecha)}` : `el ${formatoDiaMes(fecha)}`;
};

// Igual, sin la hora: «desde hace 14 minutos», «desde ayer», «desde el 3 de diciembre»
export const desdeCuandoCorto = (ms) => desdeCuando(ms).replace(/ a las \S+$/, '');

// «desde hace 14 minutos», «desde ayer a las 18:10»
export const desdeCuando = (ms) => (ms < HORA ? `desde hace ${duracion(ms)}` : `desde ${momento(Date.now() - ms)}`);
