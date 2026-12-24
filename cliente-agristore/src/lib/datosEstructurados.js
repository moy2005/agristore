// Descripción de la tienda, sus productos y sus páginas para los buscadores (schema.org).
// Solo lleva datos que también se ven en la página.
import { absoluta } from './cabeza.js';
import { rutaDeProducto } from './direcciones.js';
import { precioVigente } from './precios.js';

const EMPRESA = () => ({ '@id': absoluta('/#empresa') });

export const deEmpresa = () => [
  {
    '@type': 'Organization',
    ...EMPRESA(),
    name: 'AgriStore',
    url: absoluta('/'),
    logo: absoluta('/icono-512.png'),
    description: 'Insumos para el campo y control de invernaderos, en un solo lugar.',
  },
  { '@type': 'WebSite', name: 'AgriStore', url: absoluta('/'), inLanguage: 'es-MX', publisher: EMPRESA() },
];

// pasos: [[texto, ruta]], de lo general a lo particular
export const deMigas = (pasos) => ({
  '@type': 'BreadcrumbList',
  itemListElement: pasos.map(([name, ruta], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absoluta(ruta) })),
});

const deOpinion = ({ userName, rating, comment, createdAt }) => ({
  '@type': 'Review',
  author: { '@type': 'Person', name: userName || 'Cliente' },
  reviewRating: { '@type': 'Rating', ratingValue: rating },
  reviewBody: comment,
  datePublished: createdAt,
});

export function deProducto(producto) {
  const { _id, name, description, images = [], stock, offer, category, reviews = [], rating } = producto;
  return {
    '@type': 'Product',
    name,
    description,
    sku: _id,
    brand: { '@type': 'Brand', name: 'AgriStore' },
    ...(images.length > 0 && { image: images.map(absoluta) }),
    ...(category && { category: category.name }),
    offers: {
      '@type': 'Offer',
      url: absoluta(rutaDeProducto(producto)),
      price: precioVigente(producto),
      priceCurrency: 'MXN',
      ...(offer && { priceValidUntil: offer.endsAt }),
      availability: `https://schema.org/${stock > 0 ? 'InStock' : 'OutOfStock'}`,
      itemCondition: 'https://schema.org/NewCondition',
      seller: EMPRESA(),
    },
    // Sin reseñas no hay calificación que contar
    ...(reviews.length > 0 && {
      aggregateRating: { '@type': 'AggregateRating', ratingValue: rating, reviewCount: reviews.length },
      review: reviews.slice(0, 5).map(deOpinion),
    }),
  };
}

export const dePreguntas = (preguntas) => ({
  '@type': 'FAQPage',
  mainEntity: preguntas.map(({ pregunta, respuesta }) => ({
    '@type': 'Question',
    name: pregunta,
    acceptedAnswer: { '@type': 'Answer', text: respuesta },
  })),
});

// Tiendas con domicilio. El horario es texto libre, así que solo se ve en la página
export const deLugares = (lugares) =>
  lugares.map(({ _id, nombre, direccion, ciudad, telefono, latitud, longitud }) => ({
    '@type': 'Store',
    '@id': absoluta(`/location#${_id}`),
    name: nombre,
    url: absoluta('/location'),
    image: absoluta('/img/compartir/agristore.jpg'),
    address: { '@type': 'PostalAddress', streetAddress: direccion, addressLocality: ciudad, addressCountry: 'MX' },
    geo: { '@type': 'GeoCoordinates', latitude: latitud, longitude: longitud },
    ...(telefono && { telephone: telefono }),
    parentOrganization: EMPRESA(),
  }));
