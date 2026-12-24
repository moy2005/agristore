import api from './http';

export const createOrderRequest = (order) => api.post('/orders', order);
export const getMyOrdersRequest = (params, opciones) => api.get('/orders/mine', { ...opciones, params });
export const getOrderRequest = (id, opciones) => api.get(`/orders/${id}`, opciones);
export const cancelOrderRequest = (id) => api.post(`/orders/${id}/cancel`);

// Administración
export const getOrdersRequest = (params, opciones) => api.get('/orders', { ...opciones, params });
export const updateOrderStatusRequest = (id, estado, nota) => api.patch(`/orders/${id}/status`, { estado, ...(nota && { nota }) });
export const getSummaryRequest = (params) => api.get('/reports/summary', { params });
