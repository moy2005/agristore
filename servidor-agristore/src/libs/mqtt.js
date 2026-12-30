// Cliente MQTT del servidor: una sola conexión, abierta la primera vez que se publica
// (en Vercel, las funciones que no envían comandos no abren conexión al broker).
// En pruebas no se conecta: los mensajes quedan en `sentMessages` para inspeccionarlos.

import { randomBytes } from 'node:crypto';
import mqtt from 'mqtt';
import { MQTT_URL, MQTT_USERNAME, MQTT_PASSWORD, NODE_ENV } from '../config/env.js';
import { logger } from './logger.js';

const ESPERA_MS = 8000;
// Vercel detiene el proceso entre peticiones y el broker cierra la conexión sin que aquí se note:
// después de este tiempo sin uso se abre otra, en lugar de confiar en la anterior
const VIGENCIA_MS = 30_000;

export const sentMessages = [];

export const crearPublicador = ({ conectar, esperaMs = ESPERA_MS, vigenciaMs = VIGENCIA_MS, ahora = Date.now }) => {
    let cliente = null;
    let ultimoUso = 0;

    const cerrar = () => {
        cliente?.end(true);
        cliente = null;
    };

    // Publica con QoS 1 y espera la confirmación del broker; falla si tarda demasiado
    const publicar = (topico, mensaje) => {
        if (cliente && ahora() - ultimoUso > vigenciaMs) cerrar();
        cliente ??= conectar();
        ultimoUso = ahora();
        const usado = cliente;

        return new Promise((resolve, reject) => {
            const fallar = (error) => {
                clearTimeout(reloj);
                // La persona ya vio que falló: se cierra para que el comando no salga después, al reconectar
                if (cliente === usado) cerrar();
                reject(error);
            };
            const reloj = setTimeout(() => fallar(new Error(`Sin respuesta del broker al publicar en ${topico}`)), esperaMs);
            usado.publish(topico, mensaje, { qos: 1 }, (error) => {
                if (error) return fallar(error);
                clearTimeout(reloj);
                resolve();
            });
        });
    };

    // idle (aún no se usó), connected o connecting
    const estado = () => (!cliente ? 'idle' : cliente.connected ? 'connected' : 'connecting');

    return { publicar, estado };
};

const publicador = crearPublicador({
    conectar: () => {
        const cliente = mqtt.connect(MQTT_URL, {
            username: MQTT_USERNAME,
            password: MQTT_PASSWORD,
            clientId: `agristore-api-${randomBytes(4).toString('hex')}`,
            clean: true,
            reconnectPeriod: 2000,
            connectTimeout: 10_000,
        });
        cliente.on('connect', () => logger.info('Conectado al broker MQTT'));
        cliente.on('error', (err) => logger.error({ err }, 'Error en la conexión MQTT'));
        return cliente;
    },
});

export const publish = (topic, message) => {
    const payload = String(message);
    if (NODE_ENV === 'test') {
        sentMessages.push({ topic, message: payload });
        return Promise.resolve();
    }
    return publicador.publicar(topic, payload);
};

// Estado para /api/health
export const mqttStatus = () => publicador.estado();
