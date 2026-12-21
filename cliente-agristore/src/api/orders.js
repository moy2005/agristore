import axios from './axios';

export const createOrderRequest = (order) => axios.post('/orders', order);
export const getMyOrdersRequest = (params) => axios.get('/orders/mine', { params });
export const getOrderRequest = (id) => axios.get(`/orders/${id}`);
export const cancelOrderRequest = (id) => axios.post(`/orders/${id}/cancel`);

// Administración
export const getOrdersRequest = (params) => axios.get('/orders', { params });
export const updateOrderStatusRequest = (id, estado, nota) => axios.patch(`/orders/${id}/status`, { estado, ...(nota && { nota }) });
export const getSummaryRequest = (params) => axios.get('/reports/summary', { params });
