// Dirección real de quien visita.
// Las peticiones de la tienda pasan por Netlify, y Vercel solo ve la dirección de Netlify: sin esto, los
// límites por IP contarían a todos los visitantes como uno solo. La función de Netlify
// (cliente-agristore/netlify/edge-functions/api.js) manda la dirección junto con una clave que comparten
// los dos. Sin la clave correcta se ignora: cualquiera puede escribir una cabecera.

import { createHash, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { NODE_ENV, PROXY_SECRET } from '../config/env.js';
import { logger } from '../libs/logger.js';

// Con el hash las dos miden lo mismo, como pide timingSafeEqual
const huella = (texto) => createHash('sha256').update(texto).digest();

export const crearIpReal = ({ clave = PROXY_SECRET, env = NODE_ENV } = {}) => {
    if (!clave && env === 'production') {
        logger.error('Falta PROXY_SECRET: los límites por IP cuentan a todos los visitantes de la tienda como uno solo');
    }
    const esperada = clave && huella(clave);

    return (req, res, next) => {
        const { 'x-proxy-clave': recibida, 'x-proxy-ip': ip } = req.headers;
        delete req.headers['x-proxy-clave'];
        delete req.headers['x-proxy-ip'];
        req.porLaTienda = Boolean(esperada && recibida && isIP(ip ?? '') && timingSafeEqual(huella(recibida), esperada));
        // Express calcula req.ip a partir de esta cabecera (trust proxy)
        if (req.porLaTienda) req.headers['x-forwarded-for'] = ip;
        next();
    };
};

export const ipReal = crearIpReal();
