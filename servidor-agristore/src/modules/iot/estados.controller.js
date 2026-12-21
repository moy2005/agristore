import EstadoDispositivo from './estado-dispositivo.model.js';
import Dispositivo from './dispositivo.model.js';
import Lectura, { LECTURA_INTERVALO_MS } from './lectura.model.js';

const DIA_MS = 24 * 60 * 60 * 1000;

// Guarda la telemetría que envía el ESP32 (ya validada y autenticada en la ruta).
// El último estado se sobrescribe; el historial guarda como máximo una lectura por minuto.
export const saveEstadoDispositivo = async (req, res) => {
    const { macAddress, ...lectura } = req.body;
    const ahora = new Date();

    const anterior = await EstadoDispositivo.findOneAndUpdate(
        { macAddress },
        { $set: lectura },
        { upsert: true, new: false },
    ).lean();

    let enHistorial = false;
    if (!anterior?.lastReadingAt || ahora - anterior.lastReadingAt >= LECTURA_INTERVALO_MS) {
        await Lectura.create({ ts: ahora, mac: macAddress, ...lectura });
        await EstadoDispositivo.updateOne({ macAddress }, { lastReadingAt: ahora });
        enHistorial = true;
    }

    await Dispositivo.updateOne({ _id: req.device._id }, { lastSeenAt: ahora });

    res.status(201).json({ message: 'Estado del dispositivo guardado', enHistorial });
};

// Lecturas del historial: ?desde=&hasta= (ISO), por defecto las últimas 24 h; máximo 1440
export const getEstadosByMac = async (req, res) => {
    const { macAddress } = req.params;
    const hasta = req.query.hasta ? new Date(req.query.hasta) : new Date();
    const desde = req.query.desde ? new Date(req.query.desde) : new Date(hasta - DIA_MS);
    if (Number.isNaN(desde.getTime()) || Number.isNaN(hasta.getTime()) || desde > hasta) {
        return res.status(400).json({ message: 'Rango de fechas no válido', code: 'INVALID_RANGE' });
    }

    const lecturas = await Lectura.find({ mac: macAddress, ts: { $gte: desde, $lte: hasta } })
        .sort({ ts: -1 })
        .limit(1440)
        .select('-_id -mac')
        .lean();

    res.json(lecturas);
};

// Último estado reportado por el dispositivo
export const getUltimoEstadoByMac = async (req, res) => {
    const ultimoEstado = await EstadoDispositivo.findOne({ macAddress: req.params.macAddress });
    if (!ultimoEstado) {
        return res.status(404).json({ message: 'No se encontraron datos para este dispositivo' });
    }
    res.json(ultimoEstado);
};

// Promedio, mínimo y máximo por día de los últimos 30 días
export const getEstadisticasByMac = async (req, res) => {
    const { macAddress } = req.params;
    const desde = new Date(Date.now() - 30 * DIA_MS);

    const estadisticas = await Lectura.aggregate([
        { $match: { mac: macAddress, ts: { $gte: desde } } },
        {
            $group: {
                _id: { $dateTrunc: { date: '$ts', unit: 'day' } },
                avgTemperatura: { $avg: '$temperatura' },
                minTemperatura: { $min: '$temperatura' },
                maxTemperatura: { $max: '$temperatura' },
                avgHumedad: { $avg: '$humedad' },
                avgHumedadSuelo: { $avg: '$humedadSuelo' },
                minHumedadSuelo: { $min: '$humedadSuelo' },
                avgLuz: { $avg: '$luz' },
                registros: { $sum: 1 },
            },
        },
        { $sort: { _id: -1 } },
        { $project: { _id: 0, fecha: '$_id', avgTemperatura: 1, minTemperatura: 1, maxTemperatura: 1, avgHumedad: 1, avgHumedadSuelo: 1, minHumedadSuelo: 1, avgLuz: 1, registros: 1 } },
    ]);

    res.json(estadisticas);
};
