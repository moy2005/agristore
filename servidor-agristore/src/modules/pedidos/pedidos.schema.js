import { z } from 'zod';
import { objectIdRule, paginacionSchema } from '../../libs/paginacion.js';
import { ESTADOS } from './pedido.model.js';

// Sin saltos de línea ni caracteres de control en campos de una línea
const linea = (campo, max, min = 1) =>
    z
        .string({ error: `${campo} es requerido` })
        .trim()
        .min(min, { message: `${campo} es requerido` })
        .max(max, { message: `${campo} admite hasta ${max} caracteres` })
        .regex(/^[^\p{Cc}]*$/u, { message: `${campo} contiene caracteres no válidos` });

export const direccionSchema = z.object({
    nombre: linea('El nombre de quien recibe', 120, 3),
    telefono: z.string().trim().regex(/^\+?[\d\s-]{10,20}$/, { message: 'Teléfono no válido' }),
    calle: linea('La calle y número', 200, 3),
    colonia: linea('La colonia', 120).optional().or(z.literal('')),
    ciudad: linea('La ciudad', 120, 2),
    estado: linea('El estado', 80, 2),
    cp: z.string().trim().regex(/^\d{5}$/, { message: 'El código postal debe tener 5 dígitos' }),
    referencias: linea('Las referencias', 300).optional().or(z.literal('')),
});

export const crearPedidoSchema = z.object({
    items: z
        .array(
            z.object({
                product: objectIdRule('El producto'),
                quantity: z.coerce.number().int({ message: 'La cantidad debe ser entera' }).min(1, { message: 'La cantidad mínima es 1' }).max(100, { message: 'La cantidad máxima es 100' }),
            }),
        )
        .min(1, { message: 'El carrito está vacío' })
        .max(30, { message: 'Máximo 30 productos distintos por pedido' }),
    direccion: direccionSchema,
    // Total que vio el cliente. Si ya no coincide, el pedido no se crea (ver crearPedido)
    totalVisto: z.coerce.number().min(0).max(1_000_000_000).optional(),
});

export const cambiarEstadoSchema = z.object({
    estado: z.enum(ESTADOS, { error: 'Estado no válido' }),
    nota: linea('La nota', 300).optional(),
});

export const listarPedidosSchema = z.object({
    estado: z.enum(ESTADOS).optional(),
    q: z.string().trim().max(40).optional(),
    ...paginacionSchema,
});

export const misPedidosSchema = z.object({ ...paginacionSchema });

export const resumenSchema = z.object({
    meses: z.coerce.number().int().min(1).max(24).default(12),
    umbralStock: z.coerce.number().int().min(0).max(1000).default(5),
});
