import api from './http';

// Peticiones del panel IoT. Los comandos pasan por el API, que verifica que el dispositivo
// sea del usuario; el navegador nunca se conecta al broker MQTT.

const mac = (macAddress) => encodeURIComponent(macAddress);

export const getDispositivosUsuarioRequest = (userId, opciones) => api.get(`/usuarios/${userId}/dispositivos`, opciones);
// Administración: los de todas las cuentas
export const getDispositivosRequest = (opciones) => api.get('/dispositivos', opciones);
export const crearDispositivoRequest = (dispositivo) => api.post('/dispositivos', dispositivo);
export const cambiarDispositivoRequest = (id, cambios) => api.put(`/dispositivos/${id}`, cambios);
export const quitarDispositivoRequest = (id) => api.delete(`/dispositivos/${id}`);
export const generarClaveDispositivoRequest = (id) => api.post(`/dispositivos/${id}/clave`);

export const getUltimoEstadoRequest = (macAddress, opciones) => api.get(`/estado-dispositivo/${mac(macAddress)}/ultimo`, opciones);
export const getGraficaRequest = (macAddress, opciones) => api.get(`/estado-dispositivo/${mac(macAddress)}/grafica`, opciones);
// params: accion, desde, page, limit
export const getHistorialRequest = (macAddress, params, opciones) => api.get(`/historial/${mac(macAddress)}`, { ...opciones, params });

export const enviarComandoRequest = (macAddress, actuatorType, command) =>
    api.post('/actuadores/control-actuador', { macAddress, actuatorType, command });
