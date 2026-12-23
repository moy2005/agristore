// Ofertas: un precio menor que vale hasta una fecha. El precio normal nunca se sobrescribe, así que
// al terminar la oferta el producto vuelve solo a su precio.

// Oferta que vale en este momento, o null
export const ofertaVigente = ({ price, offer }, ahora = new Date()) =>
    offer && offer.endsAt > ahora && offer.price < price ? { price: offer.price, endsAt: offer.endsAt } : null;

// Lo que se cobra en este momento
export const precioVigente = (producto, ahora = new Date()) => ofertaVigente(producto, ahora)?.price ?? producto.price;

// La misma regla para consultas de MongoDB: filtrar y ordenar por lo que se cobra
export const esOferta = (ahora) => ({ $and: [{ $gt: ['$offer.endsAt', ahora] }, { $lt: ['$offer.price', '$price'] }] });
export const precioCobrado = (ahora) => ({ $cond: [esOferta(ahora), '$offer.price', '$price'] });

// El público solo ve ofertas que valen: una vencida se entrega como null
export const conOferta = (producto, ahora) => ({ ...producto, offer: ofertaVigente(producto, ahora) });
