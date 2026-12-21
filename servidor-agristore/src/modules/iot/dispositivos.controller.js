import Dispositivo from './dispositivo.model.js';
import mongoose from 'mongoose';
import { logger } from '../../libs/logger.js';
import { randomBytes } from 'node:crypto';
import { hashDeviceKey } from './autenticar-dispositivo.middleware.js';

// Obtener todos los dispositivos
export const getDispositivos = async (req, res) => {
    try {
        const dispositivos = await Dispositivo.find().populate('user');
        res.json(dispositivos);
    } catch (error) {
        return res.status(500).json({ message: "Hubo un fallo al obtener los dispositivos" });
    }
};

export const getDispositivosByUserId = async (req, res) => {
    try {
        const userId = req.params.userId;
        const dispositivos = await Dispositivo.find({ user: userId });
        res.json(dispositivos);
    } catch (error) {
        return res.status(500).json({ message: "Error al obtener dispositivos del usuario" });
    }
};

// Crear un dispositivo (solo para clientes)
export const createDispositivo = async (req, res) => {
    try {
        if (req.user.role !== 'cliente') {
            return res.status(403).json({ message: "Acción no permitida. Solo para clientes." });
        }

        const { macAddress, name } = req.body;

        // Verificar que el usuario que crea el dispositivo existe
        const existingUser = await mongoose.model('User').findById(req.user.id);
        if (!existingUser) {
            return res.status(404).json({ message: "Usuario no encontrado" });
        }

        const newDispositivo = new Dispositivo({
            macAddress,
            name,
            user: existingUser._id,
        });

        const savedDispositivo = await newDispositivo.save();
        res.status(201).json(savedDispositivo);
    } catch (error) {
        logger.error({ err: error });
        return res.status(500).json({ message: "Hubo un fallo al crear el dispositivo" });
    }
};

// Obtener un dispositivo por ID
export const getDispositivo = async (req, res) => {
    try {
        const dispositivo = await Dispositivo.findById(req.params.id).populate('user');
        if (!dispositivo) return res.status(404).json({ message: 'Dispositivo no encontrado' });
        res.json(dispositivo);
    } catch (error) {
        return res.status(404).json({ message: "Dispositivo no encontrado" });
    }
};

// Eliminar un dispositivo (dueño o administrador, validado en la ruta)
export const deleteDispositivo = async (req, res) => {
    try {

        const dispositivo = await Dispositivo.findByIdAndDelete(req.params.id);
        if (!dispositivo) return res.status(404).json({ message: 'Dispositivo no encontrado' });
        return res.sendStatus(204);
    } catch (error) {
        return res.status(401).json({ message: "Dispositivo no encontrado" });
    }
};

// Actualizar un dispositivo (dueño o administrador, validado en la ruta)
export const updateDispositivo = async (req, res) => {
    try {

        const { id } = req.params;
        const { user, ...updateData } = req.body;

        // Solo un administrador puede reasignar el dispositivo a otro usuario
        if (user && req.user.role !== 'admin') {
            return res.status(403).json({ message: "No puedes reasignar el dispositivo", code: "FORBIDDEN" });
        }
        if (user) {
            const existingUser = await mongoose.model('User').findById(user);
            if (!existingUser) {
                return res.status(404).json({ message: "Usuario no encontrado" });
            }
            updateData.user = existingUser._id;
        }

        const dispositivo = await Dispositivo.findByIdAndUpdate(id, updateData, { returnDocument: 'after' })
            .populate('user');

        if (!dispositivo) {
            return res.status(404).json({ message: 'Dispositivo no encontrado' });
        }

        res.json(dispositivo);
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

// Genera (o reemplaza) la clave del dispositivo. Se devuelve una sola vez; en la base solo queda su hash.
export const createDeviceKey = async (req, res) => {
    const key = `agk_${randomBytes(24).toString('base64url')}`;
    const dispositivo = await Dispositivo.findByIdAndUpdate(
        req.params.id,
        { keyHash: hashDeviceKey(key), keyPrefix: key.slice(0, 8), keyCreatedAt: new Date() },
        { returnDocument: 'after' },
    );
    if (!dispositivo) return res.status(404).json({ message: 'Dispositivo no encontrado', code: 'DEVICE_NOT_FOUND' });

    res.status(201).json({
        clave: key,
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
    if (!dispositivo) return res.status(404).json({ message: 'Dispositivo no encontrado', code: 'DEVICE_NOT_FOUND' });
    res.json(dispositivo);
};
