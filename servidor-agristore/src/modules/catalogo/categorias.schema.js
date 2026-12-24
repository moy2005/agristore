import { z } from 'zod';
import { objectIdRule } from '../../libs/paginacion.js';
import { imagenRule } from './imagen.schema.js';

export const createCategorySchema = z.object({
    name: z
        .string({ error: 'El nombre es obligatorio' })
        .trim()
        .min(2, { message: 'El nombre debe tener al menos 2 caracteres' })
        .max(80, { message: 'El nombre admite hasta 80 caracteres' }),
    description: z.string({ error: 'La descripción debe ser un texto' }).trim().max(1000, { message: 'La descripción admite hasta 1000 caracteres' }).optional(),
    // Vacía: la tienda muestra el recuadro del logo
    image: imagenRule.or(z.literal('')).optional(),
    featured: z.boolean({ error: 'Indica sí o no' }).optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const orderCategoriesSchema = z.object({
    ids: z
        .array(objectIdRule('La categoría'), { error: 'Envía las categorías en su nuevo orden' })
        .min(1)
        .max(200)
        .refine((ids) => new Set(ids).size === ids.length, { message: 'Hay una categoría repetida' }),
});

export const deleteCategoryQuerySchema = z.object({ moverA: objectIdRule('La categoría de destino').optional() });
