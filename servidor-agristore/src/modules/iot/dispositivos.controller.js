import { randomBytes } from 'node:crypto';
import Dispositivo from './dispositivo.model.js';
import EstadoDispositivo from './estado-dispositivo.model.js';
import HistorialAcciones from './historial-accion.model.js';
import Lectura from './lectura.model.js';
import User from '../auth/user.model.js';
import { IOT_REQUIRE_DEVICE_KEY } from '../../config/env.js';
import { hashDeviceKey } from './autenticar-dispositivo.middleware.js';
import { conAntiguedad } from './estados.controller.js';

const noEncontrado = (res) => res.status(404).json({ message: 'Dispositivo no encontrado', code: 'DEVICE_NOT_FOUND' });

// Clave nueva y lo que se guarda de ella: la clave solo se devuelve una vez, en la base queda su hash
const crearClave = () => {
    const clave = `agk_${randomBytes(24).toString('base64url')}`;
    return { clave, campos: { keyHash: hashDeviceKey(clave), keyPrefix: clave.slice(0, 8), keyCreatedAt: new Date() } };
};

// Agrega a cada dispositivo su último estado (o null si aún no envía datos)
const conEstado = async (dispositivos) => {
    const estados = await EstadoDispositivo.find({ macAddress: { $in: dispositivos.map((d) => d.macAddress) } }).lean();
    const porMac = new Map(estados.map((e) => [e.macAddress, e]));
    return dispositivos.map((d) => ({ ...d.toJSON(), estado: conAntiguedad(porMac.get(d.macAddress)) }));
};

// Lo que se guardó de un equipo
const borrarDatos = (macAddress) =>
    Promise.all([
        EstadoDispositivo.deleteOne({ macAddress }),
        HistorialAcciones.deleteMany({ macAddress }),
        Lectura.deleteMany({ mac: macAddress }),
    ]);

// Todos los dispositivos con su dueño y su último estado (administración)
export const getDispositivos = async (req, res) => {
    res.json(await conEstado(await Dispositivo.find().sort({ name: 1 }).populate('user', 'realName lastName email')));
};

// Dispositivos de una persona
export const getDispositivosByUserId = async (req, res) => {
    res.json(await conEstado(await Dispositivo.find({ user: req.params.userId }).sort({ createdAt: 1 })));
};

// Alta de un dispositivo en la cuenta del cliente. Si el servidor exige clave, se crea de una vez y se
// devuelve en `clave`; si no, se genera después desde el panel, cuando el firmware ya la pueda enviar.
// Un equipo sin dueño (se eliminó la cuenta que lo tenía) se puede registrar de nuevo: empieza sin clave ni datos.
export const createDispositivo = async (req, res) => {
    if (req.user.role !== 'cliente') {
        return res.status(403).json({ message: 'Solo las cuentas de clientes pueden agregar dispositivos', code: 'FORBIDDEN' });
    }
    const { macAddress, name } = req.body;
    const tomado = () => res.status(409).json({ message: 'Ese código ya está registrado', code: 'DEVICE_TAKEN' });
    const nueva = IOT_REQUIRE_DEVICE_KEY ? crearClave() : null;

    const anterior = await Dispositivo.findOne({ macAddress });
    if (anterior?.user) return tomado();
    if (anterior) {
        // La condición evita que dos personas se queden con el mismo
        const { deletedCount } = await Dispositivo.deleteOne({ _id: anterior._id, user: null });
        if (!deletedCount) return tomado();
        await borrarDatos(macAddress);
    }
    const dispositivo = await Dispositivo.create({ macAddress, name, user: req.user.id, ...nueva?.campos });
    res.status(201).json({ ...dispositivo.toJSON(), ...(nueva && { clave: nueva.clave }) });
};

// Obtener un dispositivo por ID
export const getDispositivo = async (req, res) => {
    const dispositivo = await Dispositivo.findById(req.params.id).populate('user');
    if (!dispositivo) return noEncontrado(res);
    res.json(dispositivo);
};

// Quitar un dispositivo (dueño o administrador, validado en la ruta). Sus lecturas y movimientos se borran
// con él: si otra persona registra después el mismo equipo, no debe ver los datos de la anterior.
export const deleteDispositivo = async (req, res) => {
    const dispositivo = await Dispositivo.findByIdAndDelete(req.params.id);
    if (!dispositivo) return noEncontrado(res);
    await borrarDatos(dispositivo.macAddress);
    res.sendStatus(204);
};

// Actualizar un dispositivo (dueño o administrador, validado en la ruta)
export const updateDispositivo = async (req, res) => {
    const { user, ...cambios } = req.body;

    // Solo un administrador puede reasignar el dispositivo a otro usuario
    if (user && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'No puedes reasignar el dispositivo', code: 'FORBIDDEN' });
    }
    if (user) {
        if (!(await User.exists({ _id: user }))) {
            return res.status(404).json({ message: 'Usuario no encontrado', code: 'USER_NOT_FOUND' });
        }
        cambios.user = user;
    }

    const dispositivo = await Dispositivo.findByIdAndUpdate(req.params.id, cambios, { returnDocument: 'after' }).populate('user');
    if (!dispositivo) return noEncontrado(res);
    res.json(dispositivo);
};

// Genera (o reemplaza) la clave del dispositivo. Se devuelve una sola vez; en la base solo queda su hash.
export const createDeviceKey = async (req, res) => {
    const { clave, campos } = crearClave();
    const dispositivo = await Dispositivo.findByIdAndUpdate(req.params.id, campos, { returnDocument: 'after' });
    if (!dispositivo) return noEncontrado(res);

    res.status(201).json({
        clave,
        prefijo: dispositivo.keyPrefix,
        mensaje: 'Copia la clave ahora: no se volverá a mostrar. Configúrala en el firmware como cabecera X-Device-Key.',
    });
};

// Revoca la clave: el dispositivo vuelve al modo sin clave (solo si el servidor lo permite)
export const deleteDeviceKey = async (req, res) => {
    const dispositivo = await Dispositivo.findByIdAndUpdate(
        req.params.id,
        { $unset: { keyHash: 1 }, keyPrefix: null, keyCreatedAt: null },
        { returnDocument: 'after' },
    );
    if (!dispositivo) return noEncontrado(res);
    res.json(dispositivo);
};
