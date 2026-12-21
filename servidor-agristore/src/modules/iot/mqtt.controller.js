import MQTT from 'mqtt';
import { MQTT_URL, MQTT_USERNAME, MQTT_PASSWORD } from '../../config/env.js';
import { logger } from '../../libs/logger.js';

const brokerUrl = MQTT_URL;
const mqttOptions = {
  username: MQTT_USERNAME,
  password: MQTT_PASSWORD,
  clean: true,
  reconnectPeriod: 1000,
  connectTimeout: 30 * 1000,
};

let client = null;

export const connectToBroker = () => {
  if (!client) {
    client = MQTT.connect(brokerUrl, mqttOptions);

    client.on('connect', () => {
      logger.info("Conectado al broker MQTT");
    });

    client.on('error', (err) => {
      logger.error({ err }, "Error en conexión MQTT");
    });
  }
};

export const subscribeToTopic = (topic) => {
  if (client) {
    client.subscribe(topic, (err) => {
      if (!err) {
        logger.info(`Suscrito a: ${topic}`);
      } else {
        logger.error({ err }, "Error al suscribirse");
      }
    });
  }
};

export const publishMessage = (topic, message) => {
  if (client) {
    client.publish(topic, message, { qos: 1, retain: false }, (err) => {
      if (err) {
        logger.error({ err }, `Error al publicar en ${topic}`);
      } else {
        logger.info(`Mensaje enviado a ${topic}: ${message}`);
      }
    });
  }
};

export const getSensorData = (macAddress) => {
  return new Promise((resolve, reject) => {
    if (client) {
      const sensorTopic = `mi/topico/sensor/${macAddress}`;
      subscribeToTopic(sensorTopic);

      client.on('message', (topic, message) => {
        if (topic === sensorTopic) {
          try {
            const payload = JSON.parse(message.toString());
            resolve(payload);
          } catch (error) {
            reject(error);
          }
        }
      });
    } else {
      reject(new Error("Cliente MQTT no conectado"));
    }
  });
};