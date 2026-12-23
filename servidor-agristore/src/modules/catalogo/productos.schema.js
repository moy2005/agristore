import { z } from 'zod';
import { objectIdRule, paginacionSchema } from '../../libs/paginacion.js';

const precio = z.coerce.number({ error: 'El precio es requerido' }).finite().min(0, { message: 'El precio no puede ser negativo' }).max(10_000_000);
const stock = z.coerce.number({ error: 'El stock es requerido' }).int({ message: 'El stock debe ser entero' }).min(0, { message: 'El stock no puede ser negativo' }).max(1_000_000);
// El formulario del panel envía casillas de imagen vacías: se descartan antes de validar
const imagenes = z.preprocess(
    (value) => (Array.isArray(value) ? value.filter((url) => !(typeof url === 'string' && url.trim() === '')) : value),
    z
        .array(
            z
                .string()
                .trim()
                .max(500)
                // URL https o una imagen del propio sitio (/img/…)
                .refine((v) => /^https:\/\/[^\s]+$/.test(v) || /^\/img\/[\w\-/]+\.(webp|png|jpe?g|svg|avif)$/.test(v), {
                    message: 'Cada imagen debe ser una URL https o una ruta /img/ del sitio',
                }),
        )
        .max(10),
);

// El formulario de edición reenvía la categoría poblada ({ _id, name }): se toma el _id
const referencia = (campo) =>
    z.preprocess((value) => (value && typeof value === 'object' && '_id' in value ? String(value._id) : value), objectIdRule(campo));

const oferta = z.object({
    price: precio,
    endsAt: z.coerce
        .date({ error: 'Indica hasta cuándo vale la oferta' })
        .refine((fecha) => fecha > new Date(), { message: 'La oferta debe terminar en una fecha futura' }),
});

// Solo estos campos se pueden escribir: rating y reseñas los calcula el servidor
export const createProductSchema = z.object({
    name: z.string({ error: 'El nombre es requerido' }).trim().min(2).max(120),
    description: z.string({ error: 'La descripción es requerida' }).trim().min(2).max(5000),
    category: referencia('La categoría'),
    price: precio,
    // null quita la oferta. Que sea menor al precio normal lo revisa el controlador, que conoce ambos
    offer: oferta.nullable().optional(),
    stock,
    images: imagenes.optional(),
    ficha: z
        .array(z.object({ etiqueta: z.string().trim().min(1).max(40), valor: z.string().trim().min(1).max(200) }))
        .max(15)
        .optional(),
    featured: z.boolean({ error: 'Indica sí o no' }).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const reviewSchema = z.object({
    rating: z.coerce.number({ error: 'La calificación es requerida' }).int().min(1, { message: 'La calificación va de 1 a 5' }).max(5, { message: 'La calificación va de 1 a 5' }),
    comment: z.string({ error: 'El comentario es requerido' }).trim().min(3, { message: 'El comentario es muy corto' }).max(1000),
});

export const ORDENES = {
    recientes: { createdAt: -1, _id: 1 },
    precio_asc: { cobrado: 1, _id: 1 },
    precio_desc: { cobrado: -1, _id: 1 },
    mejor_valorados: { rating: -1, _id: 1 },
    nombre: { name: 1, _id: 1 },
};

// GET /products?q=&category=&minPrice=&maxPrice=&inStock=true&onSale=true&featured=true&ids=a,b&sort=&page=&limit=
export const listProductsQuerySchema = z.object({
    q: z.string().trim().max(100).optional(),
    category: objectIdRule('La categoría').optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    inStock: z.enum(['true', 'false']).optional(),
    onSale: z.enum(['true', 'false']).optional(),
    featured: z.enum(['true', 'false']).optional(),
    // Productos concretos, para poner al día el carrito
    ids: z
        .string()
        .max(800)
        .transform((v) => v.split(',').filter(Boolean))
        .pipe(z.array(objectIdRule('El producto')).min(1).max(30))
        .optional(),
    sort: z.enum(Object.keys(ORDENES)).optional(),
    ...paginacionSchema,
});
