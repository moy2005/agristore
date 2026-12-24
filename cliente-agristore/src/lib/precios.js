// Precio de un producto. El API entrega `offer` solo mientras vale: si viene, es lo que se cobra.
export const precioVigente = (producto) => producto.offer?.price ?? producto.price;

// Rebaja en por ciento entero: 389 -> 311.20 es 20
export const rebaja = ({ price, offer }) => (offer ? Math.round((1 - offer.price / price) * 100) : 0);

const dia = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' });
export const terminaOferta = ({ endsAt }) => `Hasta el ${dia.format(new Date(endsAt))}`;

// «$3,490», «3490» o «39.5» → número. Lo que no es un precio devuelve NaN
export const leerPrecio = (texto) => {
  const limpio = String(texto).replace(/[$,\s]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(limpio) ? Number(limpio) : NaN;
};

// Una oferta vale hasta el final del día elegido, hora del centro de México.
// En el formulario ese día se escribe como lo pide <input type="date">: 2027-01-15
const comoFecha = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'America/Mexico_City' });
export const diaDe = (fecha) => comoFecha.format(new Date(fecha));
export const finDelDia = (dia) => `${dia}T23:59:59-06:00`;
