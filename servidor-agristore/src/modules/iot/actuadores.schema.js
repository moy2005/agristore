import { z } from 'zod';
import { macRule } from './iot.schema.js';

// Comandos que acepta el invernadero. Los tópicos son los que escucha el firmware actual:
// mi/topico/<tópico>/<mac>. El ventilador son dos motores, por eso publica en dos tópicos.
export const COMANDOS = {
    servo: {
        topicos: ['servo'],
        accion: 'ventana',
        valores: ['abrir', 'cerrar'],
        estadoAnterior: (estado) => (estado.ventanaAbierta ? 'Abierta' : 'Cerrada'),
    },
    riego: {
        topicos: ['riego'],
        accion: 'riego',
        valores: ['activar', 'desactivar'],
        estadoAnterior: (estado) => (estado.riegoActivo ? 'Activo' : 'Inactivo'),
    },
    ventilador: {
        topicos: ['ventilador1', 'ventilador2'],
        accion: 'ventilador',
        valores: ['encender', 'apagar'],
        estadoAnterior: (estado) => (estado.ventiladorActivo ? 'Encendido' : 'Apagado'),
    },
    velocidad: {
        topicos: ['ventilador/speed'],
        accion: 'ventilador',
        rango: [0, 255], // PWM de 8 bits
        estadoAnterior: (estado) => String(estado.ventiladorVelocidad ?? 'Desconocido'),
    },
};

export const ACTUADORES = Object.keys(COMANDOS);

export const controlActuadorSchema = z
    .object({
        macAddress: macRule,
        actuatorType: z.enum(ACTUADORES, { error: 'Tipo de actuador no válido' }),
        command: z.union([z.string().trim().max(20), z.number()], { error: 'Comando no válido' }).transform(String),
    })
    .superRefine(({ actuatorType, command }, ctx) => {
        const def = COMANDOS[actuatorType];
        if (!def) return;
        if (def.valores && !def.valores.includes(command)) {
            ctx.addIssue({ code: 'custom', path: ['command'], message: `Comando no válido para ${actuatorType}: usa ${def.valores.join(' o ')}` });
        }
        if (def.rango) {
            const [min, max] = def.rango;
            const value = Number(command);
            if (!/^\d+$/.test(command) || value < min || value > max) {
                ctx.addIssue({ code: 'custom', path: ['command'], message: `La velocidad debe ser un entero entre ${min} y ${max}` });
            }
        }
    });
