import { z } from 'zod';

// Esquema para la creación de una política
export const createPoliticaSchema = z.object({
    title: z.string({
        error: (issue) => (issue.input === undefined ? 'El título es obligatorio' : 'El título debe ser un texto'),
    }).min(1, {
        message: 'El título no puede estar vacío',
    }),
    description: z.string({
        error: (issue) => (issue.input === undefined ? 'La descripción es obligatoria' : 'La descripción debe ser un texto'),
    }).min(1, {
        message: 'La descripción no puede estar vacía',
    }),
   
});

// Esquema para la actualización de una política
export const updatePoliticaSchema = z.object({
    title: z.string({ error: 'El título debe ser un texto' }).min(1, {
        message: 'El título no puede estar vacío',
    }).optional(),
    description: z.string({ error: 'La descripción debe ser un texto' }).min(1, {
        message: 'La descripción no puede estar vacía',
    }).optional(),
   
});
