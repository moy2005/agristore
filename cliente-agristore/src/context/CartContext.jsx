// Carrito guardado en el navegador (localStorage). Solo guarda una copia para mostrar:
// al confirmar el pedido, el servidor vuelve a leer precios y existencias.

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { compararConTienda, copiaParaCarrito, tope } from '../lib/carrito';
import { calcularEnvio } from '../lib/formato';
import { medir } from '../lib/medicion';

const CLAVE = 'agristore.carrito';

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

// La página publicada se genera sin carrito: el de este navegador se lee al activarla
const POR_LEER = [];

export function CartProvider({ children, alActivar = false }) {
    const [items, setItems] = useState(() => (alActivar ? POR_LEER : leer()));
    const ultimos = useRef(items); // el carrito de este momento, para lo que responde más tarde

    useLayoutEffect(() => {
        if (items === POR_LEER) setItems(leer());
    }, [items]);

    useEffect(() => {
        if (items === POR_LEER) return;
        ultimos.current = items;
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
            const item = { ...copiaParaCarrito(producto), quantity: resultado };
            setItems((actuales) => {
                if (resultado <= 0) return actuales.filter((i) => i._id !== producto._id);
                return actuales.some((i) => i._id === producto._id)
                    ? actuales.map((i) => (i._id === producto._id ? item : i))
                    : [...actuales, item];
            });
            if (resultado > (existente?.quantity || 0)) medir('carrito');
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

    // Devuelve al carrito algo recién quitado, en su lugar
    const reponer = useCallback((item, lugar) => {
        setItems((actuales) => (actuales.some((i) => i._id === item._id) ? actuales : [...actuales.slice(0, lugar), item, ...actuales.slice(lugar)]));
    }, []);

    // Iguala el carrito con lo que dice la tienda. `consultados` son los ids que se preguntaron: los que
    // no vinieron en `productos` ya no existen. Devuelve los cambios en palabras, para contarlos.
    const ponerAlDia = useCallback((productos, consultados) => {
        const { items: nuevos, cambios } = compararConTienda(ultimos.current, productos, consultados);
        setItems(nuevos);
        return cambios;
    }, []);

    const valor = useMemo(() => {
        const unidades = items.reduce((s, i) => s + i.quantity, 0);
        const subtotal = Math.round(items.reduce((s, i) => s + i.price * i.quantity, 0) * 100) / 100;
        const envio = calcularEnvio(subtotal);
        return { items, unidades, subtotal, envio, total: subtotal + envio, agregar, cambiarCantidad, quitar, reponer, vaciar, ponerAlDia };
    }, [items, agregar, cambiarCantidad, quitar, reponer, vaciar, ponerAlDia]);

    return <CartContext.Provider value={valor}>{children}</CartContext.Provider>;
}
