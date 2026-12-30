// Endpoint de salud: estado de la API, la base de datos y el broker MQTT.
// Se usa para monitoreo y para verificar despliegues.

import { Router } from 'express';
import mongoose from 'mongoose';
import { connectDB } from '../../db/connection.js';
import { mqttStatus } from '../../libs/mqtt.js';

const router = Router();

router.get('/health', async (req, res) => {
    let db = 'conectada';
    try {
        await connectDB();
        await mongoose.connection.db.admin().command({ ping: 1 });
    } catch {
        db = 'sin conexión';
    }

    const ok = db === 'conectada';
    res.status(ok ? 200 : 503).json({
        status: ok ? 'ok' : 'degradado',
        db,
        // idle: la instancia aún no ha enviado comandos (la conexión se abre al primer uso)
        mqtt: { idle: 'en espera', connected: 'conectado', connecting: 'conectando' }[mqttStatus()],
        // tienda: llegó por Netlify con la clave correcta, así que se conoce la dirección de quien visita
        via: req.porLaTienda ? 'tienda' : 'directo',
        uptime: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
    });
});

export default router;
