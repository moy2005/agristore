import api from './http';

export const sendContactRequest = (mensaje, captchaToken) =>
    api.post('/contact', mensaje, captchaToken ? { headers: { 'cf-turnstile-response': captchaToken } } : {});

// Administración
export const getMessagesRequest = (params, opciones) => api.get('/contact', { ...opciones, params });
export const markMessageRequest = (id, leido) => api.patch(`/contact/${id}`, { leido });
export const deleteMessageRequest = (id) => api.delete(`/contact/${id}`);
