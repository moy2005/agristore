import { z } from 'zod';

// Reglas compartidas por los esquemas del módulo IoT.

export const macRule = z
    .string({ error: 'La dirección MAC es requerida' })
    .trim()
    .regex(/^[A-Za-z0-9:_-]{1,40}$/, { message: 'Dirección MAC no válida' });

// El firmware puede enviar números como texto ("23.5"); se aceptan, pero deben ser finitos
const lectura = (campo) =>
    z.coerce
        .number({ error: `${campo} debe ser un número` })
        .refine(Number.isFinite, { message: `${campo} debe ser un número` })
        .refine((value) => Math.abs(value) <= 100_000, { message: `${campo} está fuera de rango` });

// Acepta true/false, "true"/"false" y 1/0
const booleano = (campo) =>
    z.preprocess(
        (value) => ({ true: true, false: false, 1: true, 0: false })[String(value)] ?? value,
        z.boolean({ error: `${campo} debe ser verdadero o falso` }),
    );

// POST /estado-dispositivo (lo envía el ESP32)
export const telemetriaSchema = z.object({
    macAddress: macRule,
    temperatura: lectura('temperatura'),
    humedad: lectura('humedad'),
    humedadSuelo: lectura('humedadSuelo'),
    luz: lectura('luz').optional(),
    ventanaAbierta: booleano('ventanaAbierta'),
    ventiladorActivo: booleano('ventiladorActivo'),
    ventiladorVelocidad: lectura('ventiladorVelocidad'),
    riegoActivo: booleano('riegoActivo'),
});

// POST /historial-acciones (lo envía el ESP32)
export const accionDispositivoSchema = z.object({
    macAddress: macRule,
    accion: z.enum(['ventilador', 'ventana', 'riego'], { error: 'Tipo de acción no válido' }),
    estadoAnterior: z.coerce.string().max(50),
    estadoNuevo: z.coerce.string().max(50),
});
