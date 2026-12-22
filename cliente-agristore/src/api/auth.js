import axios from './axios';

// El token de Cloudflare Turnstile viaja en una cabecera para no mezclarse con los datos del formulario
const captchaHeaders = (captchaToken) => (captchaToken ? { headers: { 'cf-turnstile-response': captchaToken } } : {});

export const registerRequest = (user, captchaToken) => axios.post('/register', user, captchaHeaders(captchaToken));
export const loginRequest = (user, captchaToken) => axios.post('/login', user, captchaHeaders(captchaToken));
export const logoutRequest = () => axios.post('/session/logout');

// Comprueba la sesión al abrir la aplicación (renueva el acceso si hace falta)
export const verifyTokenRequest = () => axios.get('/verify');

export const getUsersRequest = async () => (await axios.get('/users')).data;
export const getUserRequest = (id) => axios.get(`/users/${id}`);
export const createUserRequest = (user) => axios.post('/users', user);
export const updateUserRequest = (id, user) => axios.put(`/users/${id}`, user);
export const deleteUserRequest = (id) => axios.delete(`/users/${id}`);
