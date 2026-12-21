// Cliente MQTT del servidor: una sola conexión, abierta la primera vez que se publica
// (en Vercel, las funciones que no envían comandos no abren conexión al broker).
// En pruebas no se conecta: los mensajes quedan en `sentMessages` para inspeccionarlos.

import { randomBytes } from 'node:crypto';
import mqtt from 'mqtt';
import { MQTT_URL, MQTT_USERNAME, MQTT_PASSWORD, NODE_ENV } from '../config/env.js';
import { logger } from './logger.js';

const PUBLISH_TIMEOUT_MS = 8000;
let client = null;

export const sentMessages = [];

const getClient = () => {
    if (!client) {
        client = mqtt.connect(MQTT_URL, {
            username: MQTT_USERNAME,
            password: MQTT_PASSWORD,
            clientId: `agristore-api-${randomBytes(4).toString('hex')}`,
            clean: true,
            reconnectPeriod: 2000,
            connectTimeout: 10_000,
        });
        client.on('connect', () => logger.info('Conectado al broker MQTT'));
        client.on('error', (err) => logger.error({ err }, 'Error en la conexión MQTT'));
    }
    return client;
};

// Publica con QoS 1 y espera la confirmación del broker; falla si tarda demasiado
export const publish = (topic, message) => {
    const payload = String(message);
    if (NODE_ENV === 'test') {
        sentMessages.push({ topic, message: payload });
        return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Sin respuesta del broker al publicar en ${topic}`)), PUBLISH_TIMEOUT_MS);
        getClient().publish(topic, payload, { qos: 1 }, (err) => {
            clearTimeout(timer);
            if (err) reject(err);
            else resolve();
        });
    });
};

// Estado para /api/health: idle (aún no se usó), connected o connecting
export const mqttStatus = () => {
    if (!client) return 'idle';
    return client.connected ? 'connected' : 'connecting';
};
