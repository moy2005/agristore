import { z } from 'zod';

// El cliente solo indica la cantidad; el precio sale de la base de datos
export const purchaseSchema = z.object({
    quantity: z.coerce
        .number({ error: 'La cantidad es requerida' })
        .int({ message: 'La cantidad debe ser un número entero' })
        .min(1, { message: 'La cantidad mínima es 1' })
        .max(100, { message: 'La cantidad máxima por compra es 100' }),
});
