import { z } from 'zod';

export const createUbicacionSchema = z.object({
  nombre: z.string({
    error: (issue) => (issue.input === undefined ? "El nombre es requerido" : "El nombre debe ser un texto"),
  }).min(1).max(100),
  latitud: z.number({
    error: (issue) => (issue.input === undefined ? "La latitud es requerida" : "La latitud debe ser un número"),
  }),
  longitud: z.number({
    error: (issue) => (issue.input === undefined ? "La longitud es requerida" : "La longitud debe ser un número"),
  }),
});

