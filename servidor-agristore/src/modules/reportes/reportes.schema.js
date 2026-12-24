import { z } from 'zod';

export const reporteSchema = z.object({
    // Un año o los últimos 12 meses. Sin él, el servidor elige el que más sirve hoy
    periodo: z
        .string()
        .regex(/^(20\d\d|12m)$/, { message: 'Periodo no válido' })
        .optional(),
});
