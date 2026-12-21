import axios from './axios';

export const sendContactRequest = (mensaje, captchaToken) =>
    axios.post('/contact', mensaje, captchaToken ? { headers: { 'cf-turnstile-response': captchaToken } } : {});

// Administración
export const getMessagesRequest = (params) => axios.get('/contact', { params });
export const markMessageRequest = (id, leido) => axios.patch(`/contact/${id}`, { leido });
export const deleteMessageRequest = (id) => axios.delete(`/contact/${id}`);
