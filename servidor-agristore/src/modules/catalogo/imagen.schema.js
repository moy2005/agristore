import { z } from 'zod';

// Dirección de una imagen: URL https (lo que se sube desde el panel) o un archivo del propio sitio (/img/…)
export const imagenRule = z
    .string({ error: 'La imagen debe ser una dirección' })
    .trim()
    .max(500)
    .refine((v) => /^https:\/\/[^\s]+$/.test(v) || /^\/img\/[\w\-/]+\.(webp|png|jpe?g|svg|avif)$/.test(v), {
        message: 'Cada imagen debe ser una URL https o una ruta /img/ del sitio',
    });
