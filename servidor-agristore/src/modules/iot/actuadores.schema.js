import { z } from 'zod';

// Actuadores que existen en el invernadero (coinciden con los tópicos mi/topico/<tipo>/<mac>)
export const ACTUADORES = ['servo', 'riego', 'ventilador', 'ventilador1', 'ventilador2', 'ventilador/speed'];

export const controlActuadorSchema = z.object({
    macAddress: z
        .string({ error: 'La dirección MAC es requerida' })
        .regex(/^[A-Za-z0-9:_-]{1,40}$/, { message: 'Dirección MAC no válida' }),
    actuatorType: z.enum(ACTUADORES, { error: 'Tipo de actuador no válido' }),
    command: z.union([z.string().max(20), z.number().finite()], { error: 'Comando no válido' }).transform(String),
});
