import { z } from 'zod';

// Esquema para la creación de una red social
export const createRedSocialSchema = z.object({
    plataforma: z.string({
        error: (issue) => (issue.input === undefined ? 'La plataforma es requerida' : 'La plataforma debe ser una cadena de texto'),
    })
    .trim()
    .min(1, 'La plataforma no puede estar vacía'),

    enlace: z.string({
        error: (issue) => (issue.input === undefined ? 'El enlace es requerido' : 'El enlace debe ser una cadena de texto'),
    })
    .trim()
    .min(1, 'El enlace no puede estar vacío')
    .url('El enlace debe ser una URL válida')
    // Solo enlaces web: evita guardar javascript: u otros esquemas que se ejecuten al hacer clic
    .refine((url) => /^https?:\/\//i.test(url), 'El enlace debe empezar con http:// o https://'),
});