// Autenticación del ESP32 en las rutas que escribe (telemetría e historial).
//
// - Con cabecera X-Device-Key: la clave debe pertenecer al dispositivo de la MAC enviada.
// - Sin cabecera (firmware anterior): se acepta solo si la MAC está registrada y ese dispositivo
//   aún no tiene clave. Se responde con la cabecera Deprecation para recordarlo.
//   Con IOT_REQUIRE_DEVICE_KEY=true se rechaza siempre.

import { createHash } from 'node:crypto';
import Dispositivo from './dispositivo.model.js';
import { IOT_REQUIRE_DEVICE_KEY } from '../../config/env.js';
import { logger } from '../../libs/logger.js';

export const hashDeviceKey = (key) => createHash('sha256').update(key).digest('hex');

const deny = (res, status, code, message) => res.status(status).json({ message, code });

export const createDeviceAuth = ({ requireKey = IOT_REQUIRE_DEVICE_KEY } = {}) => async (req, res, next) => {
    const key = req.get('x-device-key');
    const { macAddress } = req.body;

    if (key) {
        if (key.length > 200) return deny(res, 401, 'INVALID_DEVICE_KEY', 'Clave de dispositivo no válida');
        const device = await Dispositivo.findOne({ keyHash: hashDeviceKey(key) });
        if (!device || device.macAddress !== macAddress) {
            return deny(res, 401, 'INVALID_DEVICE_KEY', 'Clave de dispositivo no válida');
        }
        req.device = device;
        return next();
    }

    if (requireKey) return deny(res, 401, 'DEVICE_KEY_REQUIRED', 'Falta la cabecera X-Device-Key');

    const device = await Dispositivo.findOne({ macAddress }).select('+keyHash');
    if (!device) return deny(res, 403, 'DEVICE_NOT_REGISTERED', 'Dispositivo no registrado');
    if (device.keyHash) return deny(res, 401, 'DEVICE_KEY_REQUIRED', 'Este dispositivo tiene clave: envía la cabecera X-Device-Key');

    logger.warn({ macAddress }, 'Dispositivo sin X-Device-Key (firmware anterior)');
    res.set('Deprecation', 'true');
    req.device = device;
    next();
};

export const authenticateDevice = createDeviceAuth();
