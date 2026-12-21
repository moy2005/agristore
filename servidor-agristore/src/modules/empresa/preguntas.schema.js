import { z } from 'zod';

// Esquema para la creación de una FAQ
export const createFAQSchema = z.object({
    pregunta: z.string({
        error: (issue) => (issue.input === undefined ? 'La pregunta es obligatoria' : 'La pregunta debe ser un texto'),
    }).min(1, {
        message: 'La pregunta no puede estar vacía',
    }),
    respuesta: z.string({
        error: (issue) => (issue.input === undefined ? 'La respuesta es obligatoria' : 'La respuesta debe ser un texto'),
    }).min(1, {
        message: 'La respuesta no puede estar vacía',
    }),
});

// Esquema para la actualización de una FAQ
export const updateFAQSchema = z.object({
    pregunta: z.string({ error: 'La pregunta debe ser un texto' }).min(1, {
        message: 'La pregunta no puede estar vacía',
    }).optional(),
    respuesta: z.string({ error: 'La respuesta debe ser un texto' }).min(1, {
        message: 'La respuesta no puede estar vacía',
    }).optional(),
    estado: z.boolean({ error: 'El estado debe ser un valor booleano (true o false)' }).optional(),
});