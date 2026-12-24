import * as mqttService from '../../libs/mqtt.js';
import { logger } from '../../libs/logger.js';
import { COMANDOS } from './actuadores.schema.js';
import EstadoDispositivo from './estado-dispositivo.model.js';
import HistorialAcciones from './historial-accion.model.js';

// Envía un comando al invernadero. La ruta ya verificó sesión, propiedad del dispositivo y
// que el actuador y el comando estén en la lista blanca. Queda registrado en el historial.
export const controlActuator = async (req, res) => {
    const { macAddress, actuatorType, command } = req.body;
    const def = COMANDOS[actuatorType];

    const estado = (await EstadoDispositivo.findOne({ macAddress }).lean()) ?? {};

    try {
        await Promise.all(def.topicos.map((topico) => mqttService.publish(`mi/topico/${topico}/${macAddress}`, command)));
    } catch (error) {
        logger.error({ err: error, macAddress, actuatorType }, 'No se pudo publicar el comando');
        return res.status(503).json({
            success: false,
            message: 'No se pudo enviar el comando al dispositivo, inténtalo de nuevo',
            code: 'MQTT_UNAVAILABLE',
        });
    }

    const { createdAt } = await HistorialAcciones.create({
        macAddress,
        accion: def.accion,
        estadoAnterior: def.estadoAnterior(estado),
        estadoNuevo: command,
        origen: 'panel',
        usuario: req.user.id,
    });

    // `enviadoEn`: el panel lo compara con la hora del siguiente reporte para saber si el equipo cumplió
    res.status(200).json({ success: true, message: `Comando ${command} enviado a ${actuatorType}`, enviadoEn: createdAt });
};
