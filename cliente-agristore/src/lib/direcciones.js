// Direcciones legibles de la tienda: /catalog/semillas y /products/semilla-de-tomate-saladette-<id>.
// El producto se busca por el id del final, así un enlace viejo sigue sirviendo aunque cambie el nombre.
import { ancla } from './ancla.js';

export const rutaDeProducto = ({ _id, name }) => `/products/${[ancla(name), _id].filter(Boolean).join('-')}`;
export const idDeProducto = (tramo) => tramo.match(/[a-f\d]{24}$/i)?.[0] ?? tramo;

export const rutaDeCategoria = ({ name }) => `/catalog/${ancla(name)}`;
export const categoriaDe = (categorias, tramo) => categorias.find((c) => ancla(c.name) === tramo);
