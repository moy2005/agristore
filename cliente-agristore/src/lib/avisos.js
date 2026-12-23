// Avisos breves en pantalla ("Se agregó al carrito"). Los dibuja components/ui/Avisos.jsx.
//
//   toast.success('Listo')
//   toast.success('Se quitó el producto', { accion: { texto: 'Deshacer', alPulsar }, grupo: 'carrito' })
//
// Los del mismo grupo no se apilan: el nuevo toma el lugar del anterior.

const MAXIMO = 3;

let avisos = [];
let siguiente = 1;
const oyentes = new Set();

const publicar = (nuevos) => {
  avisos = nuevos;
  oyentes.forEach((avisar) => avisar());
};

export const suscribir = (oyente) => {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
};

export const leerAvisos = () => avisos;
export const cerrarAviso = (id) => publicar(avisos.filter((a) => a.id !== id));
export const cerrarGrupo = (grupo) => publicar(avisos.filter((a) => a.grupo !== grupo));

const crear = (tipo) => (texto, { accion, grupo } = {}) => {
  // El mismo mensaje no se apila: vuelve a empezar su tiempo
  const otros = avisos.filter((a) => a.texto !== texto && (!grupo || a.grupo !== grupo));
  publicar([...otros, { id: siguiente++, tipo, texto, accion, grupo }].slice(-MAXIMO));
};

export const toast = {
  success: crear('bien'),
  info: crear('dato'),
  warning: crear('cuidado'),
  warn: crear('cuidado'),
  error: crear('error'),
};
