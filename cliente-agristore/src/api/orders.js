import api from './http';

export const createOrderRequest = (order) => api.post('/orders', order);
export const getMyOrdersRequest = (params) => api.get('/orders/mine', { params });
export const getOrderRequest = (id) => api.get(`/orders/${id}`);
export const cancelOrderRequest = (id) => api.post(`/orders/${id}/cancel`);

// Administración
export const getOrdersRequest = (params) => api.get('/orders', { params });
export const updateOrderStatusRequest = (id, estado, nota) => api.patch(`/orders/${id}/status`, { estado, ...(nota && { nota }) });
export const getSummaryRequest = (params) => api.get('/reports/summary', { params });
