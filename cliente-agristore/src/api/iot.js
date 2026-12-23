import api from './http';

// Peticiones del panel IoT. Los comandos pasan por el API, que verifica que el dispositivo
// sea del usuario; el navegador nunca se conecta al broker MQTT.

const mac = (macAddress) => encodeURIComponent(macAddress);

export const getUltimoEstadoRequest = (macAddress) => api.get(`/estado-dispositivo/${mac(macAddress)}/ultimo`);

export const enviarComandoRequest = (macAddress, actuatorType, command) =>
    api.post('/actuadores/control-actuador', { macAddress, actuatorType, command });

export const getDispositivosUsuarioRequest = (userId) => api.get(`/usuarios/${userId}/dispositivos`);

export const generarClaveDispositivoRequest = (id) => api.post(`/dispositivos/${id}/clave`);
