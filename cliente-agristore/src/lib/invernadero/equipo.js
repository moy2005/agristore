// Lo que reporta y obedece un equipo, dicho con palabras del panel

export const EN_LINEA_MS = 2 * 60_000; // sin reportar más tiempo que esto, se da por desconectado
const PWM_MAXIMO = 255;

const aPorcentaje = (pwm) => Math.round((Math.min(PWM_MAXIMO, Math.max(0, pwm || 0)) / PWM_MAXIMO) * 100);
export const aPwm = (porcentaje) => Math.round((porcentaje / 100) * PWM_MAXIMO);

// Edad del último reporte en este momento
export const antiguedad = (estado, ahora) => (estado ? estado.hace + Math.max(0, ahora - estado.recibido) : Infinity);
export const enLinea = (estado, ahora) => antiguedad(estado, ahora) < EN_LINEA_MS;

// Controles según el último reporte
export const controlesDe = (estado) => ({
  ventana: Boolean(estado?.ventanaAbierta),
  riego: Boolean(estado?.riegoActivo),
  ventiladores: { activo: Boolean(estado?.ventiladorActivo), velocidad: aPorcentaje(estado?.ventiladorVelocidad) },
});

const rango = (valor, bajo, alto) => {
  if (valor < bajo) return 'Baja';
  return valor > alto ? 'Alta' : 'Óptima';
};

export const MEDIDAS = [
  { clave: 'temperatura', nombre: 'Temperatura', unidad: '°C', nivel: (v) => rango(v, 20, 30) },
  { clave: 'humedad', nombre: 'Humedad del aire', unidad: '%', nivel: (v) => rango(v, 30, 70) },
  { clave: 'humedadSuelo', nombre: 'Humedad del suelo', unidad: '%' },
  { clave: 'luz', nombre: 'Luz', unidad: '' },
];

export const ACCIONES = { ventana: 'Ventana', riego: 'Riego', ventilador: 'Ventilador' };

// El historial guarda el comando del panel («abrir») o el texto que mandó el equipo («Abierta»)
const PALABRAS = {
  abrir: 'Abierta',
  cerrar: 'Cerrada',
  activar: 'Activo',
  desactivar: 'Inactivo',
  encender: 'Encendido',
  apagar: 'Apagado',
};

export const describirMovimiento = ({ accion, estadoNuevo }) => {
  if (accion === 'ventilador' && /^\d+$/.test(estadoNuevo)) return `Al ${aPorcentaje(Number(estadoNuevo))} %`;
  return PALABRAS[estadoNuevo] ?? estadoNuevo;
};

export const MAC = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/;

// «aabbcc» → «AA:BB:CC», para escribir el código sin los dos puntos
export const escribirMac = (texto) =>
  texto
    .toUpperCase()
    .replace(/[^0-9A-F]/g, '')
    .slice(0, 12)
    .replace(/(..)(?=.)/g, '$1:');
