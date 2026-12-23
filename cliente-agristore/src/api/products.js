import axios from "./axios";

// Peticiones relacionadas con productos
// params: q, category, minPrice, maxPrice, inStock, sort, page, limit
export const getProductsRequest = (params, opciones) => axios.get("/products", { ...opciones, params });

export const getProductRequest = (id) => axios.get(`/products/${id}`);

export const createProductRequest = (product) => axios.post("/products", product);

export const updateProductRequest = (id, product) => axios.put(`/products/${id}`, product);

export const deleteProductRequest = (id) => axios.delete(`/products/${id}`);

export const addReviewRequest = (id, review) => axios.post(`/products/${id}/reviews`, review);


