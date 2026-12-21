// Verifica que el usuario autenticado sea dueño del dispositivo (o administrador).
// Si no lo es, responde 404 para no revelar qué direcciones MAC existen.

import Dispositivo from './dispositivo.model.js';

const deny = (res) => res.status(404).json({ message: 'Dispositivo no encontrado', code: 'DEVICE_NOT_FOUND' });

const checkAccess = (getFilter) => async (req, res, next) => {
    const filter = getFilter(req);
    if (!filter) return deny(res);
    if (req.user?.role === 'admin') return next();

    const owned = await Dispositivo.exists({ ...filter, user: req.user?.id });
    return owned ? next() : deny(res);
};

// MAC en la ruta: /estado-dispositivo/:macAddress, /historial/:macAddress…
export const requireDeviceByMacParam = checkAccess((req) =>
    typeof req.params.macAddress === 'string' ? { macAddress: req.params.macAddress } : null,
);

// MAC en el cuerpo: control de actuadores
export const requireDeviceByMacBody = checkAccess((req) =>
    typeof req.body?.macAddress === 'string' ? { macAddress: req.body.macAddress } : null,
);

// Id del dispositivo en la ruta: /dispositivos/:id
export const requireDeviceById = checkAccess((req) => ({ _id: req.params.id }));
