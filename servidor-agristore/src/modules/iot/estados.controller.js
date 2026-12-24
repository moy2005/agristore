import EstadoDispositivo from './estado-dispositivo.model.js';
import Dispositivo from './dispositivo.model.js';
import Lectura, { LECTURA_INTERVALO_MS } from './lectura.model.js';

const DIA_MS = 24 * 60 * 60 * 1000;

// Agrega cuánto hace (en ms) que reportó el equipo, con el reloj del servidor: el del navegador puede estar mal
export const conAntiguedad = (estado) => (estado ? { ...estado, hace: Math.max(0, Date.now() - new Date(estado.updatedAt)) } : null);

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

// Último estado reportado por el dispositivo; null si todavía no ha enviado nada
export const getUltimoEstadoByMac = async (req, res) => {
    res.json(conAntiguedad(await EstadoDispositivo.findOne({ macAddress: req.params.macAddress }).lean()));
};

const MEDIDAS = ['temperatura', 'humedad', 'humedadSuelo', 'luz'];
const TRAMO_MIN = 30;

// Datos para dibujar las últimas 24 horas: un promedio cada media hora y el mínimo y máximo del día.
// Los tramos sin lecturas no vienen, para que se note cuándo el equipo no reportó.
export const getGraficaByMac = async (req, res) => {
    const hasta = new Date();
    const desde = new Date(hasta - DIA_MS);
    const tramos = await Lectura.aggregate([
        { $match: { mac: req.params.macAddress, ts: { $gte: desde, $lte: hasta } } },
        {
            $group: {
                _id: { $dateTrunc: { date: '$ts', unit: 'minute', binSize: TRAMO_MIN } },
                ...Object.fromEntries(
                    MEDIDAS.flatMap((m) => [
                        [m, { $avg: `$${m}` }],
                        [`${m}Min`, { $min: `$${m}` }],
                        [`${m}Max`, { $max: `$${m}` }],
                    ]),
                ),
            },
        },
        { $sort: { _id: 1 } },
    ]);

    // Un equipo sin sensor de luz no trae ese dato: su medida queda vacía
    const medidas = Object.fromEntries(
        MEDIDAS.map((m) => {
            const con = tramos.filter((t) => Number.isFinite(t[m]));
            return [
                m,
                con.length === 0
                    ? null
                    : {
                          min: Math.min(...con.map((t) => t[`${m}Min`])),
                          max: Math.max(...con.map((t) => t[`${m}Max`])),
                          puntos: con.map((t) => [t._id, Math.round(t[m] * 10) / 10]),
                      },
            ];
        }),
    );
    res.json({ desde, hasta, tramoMin: TRAMO_MIN, medidas });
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
