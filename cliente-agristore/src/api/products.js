import api from "./http";

// Peticiones relacionadas con productos
// params: q, category, minPrice, maxPrice, inStock, onSale, featured, ids, sort, page, limit
export const getProductsRequest = (params, opciones) => api.get("/products", { ...opciones, params });

export const getProductRequest = (id, opciones) => api.get(`/products/${id}`, opciones);

export const createProductRequest = (product) => api.post("/products", product);

export const updateProductRequest = (id, product) => api.put(`/products/${id}`, product);

export const deleteProductRequest = (id) => api.delete(`/products/${id}`);

export const addReviewRequest = (id, review) => api.post(`/products/${id}/reviews`, review);


