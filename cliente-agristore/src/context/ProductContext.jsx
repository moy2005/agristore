/* eslint-disable react-refresh/only-export-components -- proveedor y hook se exportan juntos */
// Productos para la administración y la portada. Las operaciones relanzan el error
// para que cada página muestre el mensaje adecuado.

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
    getProductsRequest,
    getProductRequest,
    createProductRequest,
    updateProductRequest,
    deleteProductRequest,
} from '../api/products';
import { consultas } from '../consultas/cliente';

const ProductContext = createContext(null);

// Lo que cambia la administración se ve enseguida en la tienda
const refrescarTienda = () => consultas.invalidateQueries();

export const useProducts = () => {
    const context = useContext(ProductContext);
    if (!context) throw new Error('useProducts debe usarse dentro de ProductProvider');
    return context;
};

export function ProductProvider({ children }) {
    const [products, setProducts] = useState([]);

    const getProducts = useCallback(async (params) => {
        const { data } = await getProductsRequest(params);
        setProducts(data);
        return data;
    }, []);

    const getProduct = useCallback(async (id) => (await getProductRequest(id)).data, []);

    const createProduct = useCallback(async (product) => {
        const { data } = await createProductRequest(product);
        refrescarTienda();
        setProducts((actual) => [...actual, data]);
        return data;
    }, []);

    const updateProduct = useCallback(async (id, product) => {
        const { data } = await updateProductRequest(id, product);
        refrescarTienda();
        setProducts((actual) => actual.map((p) => (p._id === id ? { ...p, ...data } : p)));
        return data;
    }, []);

    const deleteProduct = useCallback(async (id) => {
        await deleteProductRequest(id);
        refrescarTienda();
        setProducts((actual) => actual.filter((p) => p._id !== id));
    }, []);

    const value = useMemo(
        () => ({ products, getProducts, getProduct, createProduct, updateProduct, deleteProduct }),
        [products, getProducts, getProduct, createProduct, updateProduct, deleteProduct],
    );

    return <ProductContext.Provider value={value}>{children}</ProductContext.Provider>;
}
