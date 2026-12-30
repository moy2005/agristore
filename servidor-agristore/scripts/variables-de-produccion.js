// Escribe .env.produccion: las variables que se pegan en Vercel, a partir de tu .env.
//
//   npm run produccion:variables -- --sitio https://agristore-mx.netlify.app
//
// Usa la base `agristore` en lugar de la de desarrollo y claves nuevas al azar. No imprime ningún valor
// ni sobrescribe el archivo: si ya existe, sus claves pueden estar en uso. Git lo ignora (.env.*).

import { randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parse } from 'dotenv';

const ARCHIVO = '.env.produccion';
const BASE = 'agristore';
const azar = () => randomBytes(48).toString('hex');

const { values } = parseArgs({ options: { sitio: { type: 'string' } } });
let sitio;
try {
    sitio = new URL(values.sitio);
    if (sitio.protocol !== 'https:') throw new Error('sin https');
} catch {
    console.error('Uso: npm run produccion:variables -- --sitio https://tu-sitio.netlify.app');
    process.exit(1);
}

const local = parse(readFileSync('.env'));
const uri = new URL(local.MONGODB_URI);
uri.pathname = `/${BASE}`;

// Las claves de prueba de Turnstile aprueban a cualquiera: no se copian
const turnstile = /^[123]x0/.test(local.TURNSTILE_SECRET_KEY ?? '') ? '' : local.TURNSTILE_SECRET_KEY;

const variables = {
    MONGODB_URI: uri.href,
    TOKEN_SECRET: azar(),
    PROXY_SECRET: azar(),
    GMAIL_USER: local.GMAIL_USER,
    GMAIL_PASS: local.GMAIL_PASS,
    CONTACT_EMAIL: local.CONTACT_EMAIL,
    FRONTEND_URL: sitio.origin,
    CLIENT_URL: sitio.origin,
    MQTT_URL: local.MQTT_URL,
    MQTT_USERNAME: local.MQTT_USERNAME,
    MQTT_PASSWORD: local.MQTT_PASSWORD,
    TURNSTILE_SECRET_KEY: turnstile,
    CLOUDINARY_CLOUD_NAME: local.CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY: local.CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET: local.CLOUDINARY_API_SECRET,
    IOT_REQUIRE_DEVICE_KEY: 'false',
};

// Entre comillas simples solo si hace falta: la contraseña de aplicación de Gmail trae espacios
const escribir = (valor) => (/[\s#"']/.test(valor) ? `'${valor}'` : valor);
const opcionales = ['CONTACT_EMAIL', 'MQTT_PASSWORD'];
const lineas = Object.entries(variables)
    .filter(([nombre, valor]) => valor || !opcionales.includes(nombre))
    .map(([nombre, valor]) => `${nombre}=${escribir(valor ?? '')}`);

try {
    writeFileSync(ARCHIVO, `${lineas.join('\n')}\n`, { flag: 'wx', mode: 0o600 });
} catch (error) {
    if (error.code !== 'EEXIST') throw error;
    console.error(`${ARCHIVO} ya existe y no se tocó. Si quieres claves nuevas, bórralo antes.`);
    process.exit(1);
}

console.log(`Se escribió ${ARCHIVO} con ${lineas.length} variables para la base "${BASE}" y ${sitio.origin}`);
const faltan = lineas.filter((l) => l.endsWith('=')).map((l) => l.slice(0, -1));
if (faltan.length) console.log(`Faltan por llenar a mano: ${faltan.join(', ')}`);
