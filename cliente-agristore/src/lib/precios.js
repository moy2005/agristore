// Precio de un producto. El API entrega `offer` solo mientras vale: si viene, es lo que se cobra.
export const precioVigente = (producto) => producto.offer?.price ?? producto.price;

// Rebaja en por ciento entero: 389 -> 311.20 es 20
export const rebaja = ({ price, offer }) => (offer ? Math.round((1 - offer.price / price) * 100) : 0);

const dia = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' });
export const terminaOferta = ({ endsAt }) => `Hasta el ${dia.format(new Date(endsAt))}`;
