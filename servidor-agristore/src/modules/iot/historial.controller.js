import HistorialAcciones from './historial-accion.model.js';
import { enviarPagina, resolverPaginacion } from '../../libs/paginacion.js';

// Guardar una acción reportada por el ESP32 (validada y autenticada en la ruta)
export const saveAccion = async (req, res) => {
    const { macAddress, accion, estadoAnterior, estadoNuevo } = req.body;
    const nuevaAccion = await HistorialAcciones.create({
        macAddress,
        accion,
        estadoAnterior,
        estadoNuevo,
        origen: 'dispositivo',
    });
    res.status(201).json({ message: 'Acción registrada correctamente', accion: nuevaAccion });
};

// Movimientos de un equipo, del más reciente al más antiguo: ?accion=&desde=&page=&limit=
// Sin movimientos devuelve una lista vacía. El total va en X-Total-Count.
export const getHistorial = async (req, res) => {
    const { accion, desde, page, limit } = req.validatedQuery;
    const filtro = { macAddress: req.params.macAddress };
    if (accion) filtro.accion = accion;
    if (desde) filtro.createdAt = { $gte: desde };

    const pag = resolverPaginacion({ page, limit }, { maxSinPaginar: 100 });
    const [acciones, total] = await Promise.all([
        HistorialAcciones.find(filtro)
            .sort({ createdAt: -1, _id: -1 })
            .skip(pag.skip)
            .limit(pag.limit)
            .select('accion estadoAnterior estadoNuevo origen createdAt')
            .lean(),
        HistorialAcciones.countDocuments(filtro),
    ]);
    enviarPagina(res, acciones, total, pag);
};
