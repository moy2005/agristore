import { formatoPrecio } from './formato';
import { precioVigente } from './precios';

const MAX_POR_PRODUCTO = 100; // por pedido, igual que el servidor

// Cuántas unidades se pueden llevar de un producto
export const tope = (stock) => Math.max(0, Math.min(MAX_POR_PRODUCTO, Number.isInteger(stock) ? stock : MAX_POR_PRODUCTO));

// Lo que el carrito guarda de un producto
export const copiaParaCarrito = (producto) => ({
  _id: producto._id,
  name: producto.name,
  price: precioVigente(producto),
  image: producto.images?.[0] || '',
  stock: producto.stock,
});

// Compara el carrito con los productos que devolvió la tienda. Los ids consultados que no vinieron ya no existen.
export const compararConTienda = (items, productos, consultados) => {
  const cambios = [];
  const nuevos = items.flatMap((item) => {
    if (!consultados.includes(item._id)) return [item];
    const producto = productos.find((p) => p._id === item._id);
    if (!producto) {
      cambios.push(`${item.name} ya no está en la tienda y se quitó.`);
      return [];
    }
    const actual = copiaParaCarrito(producto);
    if (tope(actual.stock) === 0) {
      cambios.push(`${actual.name} se agotó y se quitó.`);
      return [];
    }
    const quantity = Math.min(item.quantity, tope(actual.stock));
    if (quantity < item.quantity) cambios.push(`De ${actual.name} solo quedan ${quantity}: ajustamos la cantidad.`);
    if (actual.price !== item.price) {
      cambios.push(`${actual.name} ahora cuesta ${formatoPrecio(actual.price)}; antes, ${formatoPrecio(item.price)}.`);
    }
    return [{ ...actual, quantity }];
  });
  return { items: nuevos, cambios };
};
