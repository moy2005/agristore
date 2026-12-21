// Carrito guardado en el navegador (localStorage). Solo guarda una copia para mostrar:
// al confirmar el pedido, el servidor vuelve a leer precios y existencias.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { calcularEnvio } from '../lib/formato';

const CLAVE = 'agristore.carrito';
const MAX_POR_PRODUCTO = 100;

const CartContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) throw new Error('useCart debe usarse dentro de CartProvider');
    return context;
};

const leer = () => {
    try {
        const items = JSON.parse(localStorage.getItem(CLAVE));
        return Array.isArray(items) ? items.filter((i) => i?._id && Number.isInteger(i.quantity) && i.quantity > 0) : [];
    } catch {
        return [];
    }
};

const tope = (stock) => Math.max(0, Math.min(MAX_POR_PRODUCTO, Number.isInteger(stock) ? stock : MAX_POR_PRODUCTO));

// eslint-disable-next-line react/prop-types
export function CartProvider({ children }) {
    const [items, setItems] = useState(leer);

    useEffect(() => {
        localStorage.setItem(CLAVE, JSON.stringify(items));
    }, [items]);

    // Mantiene el carrito igual entre pestañas abiertas
    useEffect(() => {
        const sincronizar = (e) => e.key === CLAVE && setItems(leer());
        window.addEventListener('storage', sincronizar);
        return () => window.removeEventListener('storage', sincronizar);
    }, []);

    // Agrega un producto; devuelve la cantidad que queda en el carrito (limitada por el stock)
    const agregar = useCallback(
        (producto, cantidad = 1) => {
            const existente = items.find((i) => i._id === producto._id);
            const resultado = Math.min(tope(producto.stock), (existente?.quantity || 0) + cantidad);
            const item = {
                _id: producto._id,
                name: producto.name,
                price: producto.price,
                image: producto.images?.[0] || producto.image || '',
                stock: producto.stock,
                quantity: resultado,
            };
            setItems((actuales) => {
                if (resultado <= 0) return actuales.filter((i) => i._id !== producto._id);
                return actuales.some((i) => i._id === producto._id)
                    ? actuales.map((i) => (i._id === producto._id ? item : i))
                    : [...actuales, item];
            });
            return resultado;
        },
        [items],
    );

    const cambiarCantidad = useCallback((id, cantidad) => {
        setItems((actuales) =>
            actuales
                .map((i) => (i._id === id ? { ...i, quantity: Math.min(tope(i.stock), Math.max(0, Math.trunc(cantidad) || 0)) } : i))
                .filter((i) => i.quantity > 0),
        );
    }, []);

    const quitar = useCallback((id) => setItems((actuales) => actuales.filter((i) => i._id !== id)), []);
    const vaciar = useCallback(() => setItems([]), []);

    // Actualiza precio y existencias con lo que dice el catálogo
    const sincronizarProducto = useCallback((producto) => {
        setItems((actuales) =>
            actuales
                .map((i) =>
                    i._id === producto._id
                        ? { ...i, name: producto.name, price: producto.price, stock: producto.stock, quantity: Math.min(i.quantity, tope(producto.stock)) }
                        : i,
                )
                .filter((i) => i.quantity > 0),
        );
    }, []);

    const valor = useMemo(() => {
        const unidades = items.reduce((s, i) => s + i.quantity, 0);
        const subtotal = Math.round(items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
        const envio = calcularEnvio(subtotal);
        return { items, unidades, subtotal, envio, total: subtotal + envio, agregar, cambiarCantidad, quitar, vaciar, sincronizarProducto };
    }, [items, agregar, cambiarCantidad, quitar, vaciar, sincronizarProducto]);

    return <CartContext.Provider value={valor}>{children}</CartContext.Provider>;
}
