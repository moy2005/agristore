import mqtt from 'mqtt';
import { MQTT_URL, MQTT_USERNAME, MQTT_PASSWORD } from '../config/env.js';

// Configuración del cliente MQTT
const client = mqtt.connect(MQTT_URL, {
    username: MQTT_USERNAME,
    password: MQTT_PASSWORD
});

client.on('connect', () => {
    console.log("✅ Conectado al broker MQTT");
});

client.on('error', (err) => {
    console.error("❌ Error en la conexión MQTT:", err);
});

// Función para publicar mensajes MQTT
const publish = (topic, message) => {
    return new Promise((resolve, reject) => {
        client.publish(topic, message, { qos: 1 }, (err) => {
            if (err) {
                reject(err);
            } else {
                resolve();
            }
        });
    });
};

// Función para suscribirse a un tema MQTT
const subscribe = (topic, callback) => {
    client.subscribe(topic, (err) => {
        if (err) {
            console.error(`❌ Error al suscribirse a ${topic}:`, err);
        } else {
            console.log(`✅ Suscrito a ${topic}`);
            client.on('message', (receivedTopic, message) => {
                if (receivedTopic === topic) {
                    callback(message.toString());
                }
            });
        }
    });
};

// Estado de la conexión, usado por /api/health
const isMqttConnected = () => client.connected;

export { publish, subscribe, isMqttConnected };
