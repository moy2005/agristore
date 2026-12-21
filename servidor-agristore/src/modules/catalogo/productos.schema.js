import { z } from 'zod'; 

export const createProductSchema = z.object({
    name: z.string({ error: 'El nombre es requerido' }),
    description: z.string({ error: 'La descripción debe ser String' }),
    category: z.string({ error: 'La categoría es requerida' }),
    price: z.number({ error: 'El precio es requerido' }),
    stock: z.number({ error: 'El stock es requerido' }),
    images: z.array(z.string()).optional(),
    marca: z.string({ error: 'La marca es requerida' }),
    rating: z.number().default(0),
    reviews: z.array(z.object({
        user: z.string({ error: 'El usuario es requerido' }),
        rating: z.number({ error: 'La calificación es requerida' }),
        comment: z.string({ error: 'El comentario es requerido' }),
        createdAt: z.date().default(new Date()),
    })).optional(),
});

