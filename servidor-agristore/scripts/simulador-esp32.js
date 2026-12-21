// Simulador del ESP32 del invernadero: hace lo mismo que el firmware real.
// - Escucha los comandos en mi/topico/<actuador>/<mac> (MQTT).
// - Envía su estado a POST /api/estado-dispositivo cada pocos segundos, con X-Device-Key.
// - El clima evoluciona: el ventilador y la ventana enfrían, el riego humedece el suelo.
//
//   npm run simulador -- --mac AA:BB:CC:DD:EE:FF --clave agk_xxx [--api http://localhost:4000/api] [--intervalo 5]
//
// El dispositivo debe estar registrado en el panel con esa MAC. Sin --clave usa el modo
// del firmware anterior (solo funciona si el dispositivo aún no tiene clave).
// Usa el broker de MQTT_URL / MQTT_USERNAME / MQTT_PASSWORD del .env, o SIM_MQTT_USERNAME
// y SIM_MQTT_PASSWORD si se define un token propio para el simulador.

import 'dotenv/config';
import { parseArgs } from 'node:util';
import mqtt from 'mqtt';

const { values } = parseArgs({
    options: {
        mac: { type: 'string' },
        clave: { type: 'string', default: process.env.SIM_DEVICE_KEY },
        api: { type: 'string', default: `http://localhost:${process.env.PORT || 4000}/api` },
        intervalo: { type: 'string', default: '5' },
    },
});

if (!values.mac) {
    console.error('Uso: npm run simulador -- --mac AA:BB:CC:DD:EE:FF --clave agk_xxx [--api URL] [--intervalo segundos]');
    process.exit(1);
}

const mac = values.mac;
const intervaloMs = Math.max(1, Number(values.intervalo)) * 1000;

const estado = {
    temperatura: 27,
    humedad: 65,
    humedadSuelo: 45,
    luz: 600,
    ventanaAbierta: false,
    ventiladorActivo: false,
    ventiladorVelocidad: 0,
    riegoActivo: false,
};

// Aplica un comando igual que el firmware
const aplicarComando = (actuador, comando) => {
    switch (actuador) {
        case 'servo':
            estado.ventanaAbierta = comando === 'abrir';
            break;
        case 'riego':
            estado.riegoActivo = comando === 'activar';
            break;
        case 'ventilador1':
        case 'ventilador2':
            estado.ventiladorActivo = comando === 'encender';
            if (estado.ventiladorActivo && estado.ventiladorVelocidad === 0) estado.ventiladorVelocidad = 180;
            break;
        case 'ventilador/speed':
            estado.ventiladorVelocidad = Math.min(255, Math.max(0, Number.parseInt(comando, 10) || 0));
            break;
        default:
            return false;
    }
    return true;
};

// Un paso de clima: sol, ventilación, riego y evaporación, con algo de ruido
const simularClima = () => {
    const ruido = () => (Math.random() - 0.5) * 0.4;
    const hora = new Date().getHours();
    const sol = hora >= 7 && hora <= 19 ? 1 : 0;
    const ventilacion = (estado.ventiladorActivo ? estado.ventiladorVelocidad / 255 : 0) + (estado.ventanaAbierta ? 0.5 : 0);

    estado.temperatura += 0.15 * sol - 0.35 * ventilacion + 0.02 * (22 - estado.temperatura) + ruido();
    estado.humedad += (estado.riegoActivo ? 0.6 : 0) - 0.4 * ventilacion + ruido();
    estado.humedadSuelo += estado.riegoActivo ? 1.5 : -0.15 * (1 + sol);
    estado.luz = sol ? 550 + Math.round(Math.random() * 150) : 5;

    estado.temperatura = Math.round(Math.min(45, Math.max(5, estado.temperatura)) * 10) / 10;
    estado.humedad = Math.round(Math.min(100, Math.max(10, estado.humedad)) * 10) / 10;
    estado.humedadSuelo = Math.round(Math.min(100, Math.max(0, estado.humedadSuelo)) * 10) / 10;
};

const enviarEstado = async () => {
    simularClima();
    try {
        const res = await fetch(`${values.api}/estado-dispositivo`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(values.clave && { 'X-Device-Key': values.clave }) },
            body: JSON.stringify({ macAddress: mac, ...estado }),
        });
        const linea = `${estado.temperatura} °C · ${estado.humedad} % aire · ${estado.humedadSuelo} % suelo`;
        if (res.ok) {
            console.log(`[${new Date().toLocaleTimeString()}] enviado (${res.status}) ${linea}${res.headers.get('deprecation') ? ' · sin clave (obsoleto)' : ''}`);
        } else {
            const body = await res.json().catch(() => ({}));
            console.error(`[${new Date().toLocaleTimeString()}] rechazado (${res.status}) ${body.code ?? ''} ${body.message ?? ''}`);
        }
    } catch (error) {
        console.error(`No se pudo contactar al API (${values.api}): ${error.message}`);
    }
};

const client = mqtt.connect(process.env.MQTT_URL, {
    username: process.env.SIM_MQTT_USERNAME || process.env.MQTT_USERNAME,
    password: process.env.SIM_MQTT_PASSWORD ?? process.env.MQTT_PASSWORD ?? '',
    clientId: `simulador-${mac.replace(/[^\w]/g, '')}-${Math.random().toString(16).slice(2, 6)}`,
});

const topicos = [`mi/topico/+/${mac}`, `mi/topico/ventilador/speed/${mac}`];

client.on('connect', () => {
    client.subscribe(topicos, { qos: 1 }, (err) => {
        if (err) console.error('No se pudo suscribir a los comandos:', err.message);
        else console.log(`Simulador ${mac} escuchando comandos en ${topicos.join(' y ')}`);
    });
});

client.on('message', (topic, payload) => {
    const actuador = topic.slice('mi/topico/'.length, -(mac.length + 1));
    const comando = payload.toString();
    if (aplicarComando(actuador, comando)) {
        console.log(`  ↳ comando recibido: ${actuador} = ${comando}`);
        enviarEstado(); // reporta el cambio de inmediato, como el firmware
    }
});

client.on('error', (err) => console.error('Error MQTT:', err.message));

enviarEstado();
const timer = setInterval(enviarEstado, intervaloMs);

process.on('SIGINT', () => {
    clearInterval(timer);
    client.end(true, () => process.exit(0));
});
