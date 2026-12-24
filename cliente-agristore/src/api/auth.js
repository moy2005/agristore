import api from './http';

// El token de Cloudflare Turnstile viaja en una cabecera para no mezclarse con los datos del formulario
const captchaHeaders = (captchaToken) => (captchaToken ? { headers: { 'cf-turnstile-response': captchaToken } } : {});

export const registerRequest = (user, captchaToken) => api.post('/register', user, captchaHeaders(captchaToken));
export const loginRequest = (user, captchaToken) => api.post('/login', user, captchaHeaders(captchaToken));
export const forgotPasswordRequest = (email, captchaToken) => api.post('/forgot-password', { email }, captchaHeaders(captchaToken));
// Enlace del correo para elegir otra contraseña: dura 30 minutos y sirve una vez
export const comprobarEnlaceRequest = (token, opciones) => api.get(`/verifyToken/${encodeURIComponent(token)}`, opciones);
export const resetPasswordRequest = (token, newPassword) => api.post('/reset-password', { token, newPassword });
export const logoutRequest = () => api.post('/session/logout');

// Comprueba la sesión al abrir la aplicación (renueva el acceso si hace falta)
export const verifyTokenRequest = () => api.get('/verify');

// Administración. params: q, role, page, limit
export const getUsersRequest = (params, opciones) => api.get('/users', { ...opciones, params });
export const getUserRequest = (id, opciones) => api.get(`/users/${id}`, opciones);
export const createUserRequest = (user) => api.post('/users', user);
export const updateUserRequest = (id, user) => api.put(`/users/${id}`, user);
export const deleteUserRequest = (id) => api.delete(`/users/${id}`);
