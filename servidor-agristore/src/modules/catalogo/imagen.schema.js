import { z } from 'zod';

// Dirección de una imagen: una foto subida desde el panel (Cloudinary) o un archivo del propio sitio (/img/…).
// La política de seguridad de la tienda (publicar/cabeceras.js) no muestra imágenes de otros sitios.
export const imagenRule = z
    .string({ error: 'La imagen debe ser una dirección' })
    .trim()
    .max(500)
    .refine((v) => /^https:\/\/res\.cloudinary\.com\/[^\s]+$/.test(v) || /^\/img\/[\w\-/]+\.(webp|png|jpe?g|svg|avif)$/.test(v), {
        message: 'Cada imagen debe ser una foto subida desde el panel o una ruta /img/ del sitio',
    });
