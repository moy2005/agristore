import { z } from 'zod';

// Campo de texto con sus mensajes en español: texto('El título', 120)
export const texto = (campo, max, { obligatorio = 'obligatorio' } = {}) =>
    z
        .string({ error: (issue) => (issue.input === undefined ? `${campo} es ${obligatorio}` : `${campo} debe ser un texto`) })
        .trim()
        .min(1, { message: `${campo} no puede quedar en blanco` })
        .max(max, { message: `${campo} admite hasta ${max} caracteres` });

// Texto que se puede dejar vacío
export const opcional = (campo, max) =>
    z
        .string({ error: `${campo} debe ser un texto` })
        .trim()
        .max(max, { message: `${campo} admite hasta ${max} caracteres` })
        .optional();

// Lugar en la lista: primero el número menor
export const orden = z.number({ error: 'El orden debe ser un número' }).int({ message: 'El orden debe ser un número entero' }).min(0).max(999).optional();

const OBLIGATORIA = { obligatorio: 'obligatoria' };

// Misión y visión
export const declaracionSchema = z.object({
    title: texto('El título', 120),
    description: texto('La descripción', 600, OBLIGATORIA),
});

// La descripción admite un formato sencillo: una línea "## " es un subtítulo, las que empiezan
// con "- " son una lista y una línea en blanco separa párrafos
export const politicaSchema = z.object({
    title: texto('El título', 120),
    resumen: opcional('La versión corta', 300),
    description: texto('La descripción', 20000, OBLIGATORIA),
    orden,
});

export const preguntaSchema = z.object({
    pregunta: texto('La pregunta', 200, OBLIGATORIA),
    respuesta: texto('La respuesta', 2000, OBLIGATORIA),
    tema: opcional('El tema', 60),
    orden,
});

const telefono = (vacio) =>
    z
        .string({ error: (issue) => (issue.input === undefined ? 'El teléfono es obligatorio' : 'El teléfono debe ser un texto') })
        .trim()
        .regex(vacio ? /^(\+?[\d\s()-]{10,20})?$/ : /^\+?[\d\s()-]{10,20}$/, { message: 'El teléfono no es válido' });

export const datosLegalesSchema = z.object({
    nombre: texto('El nombre', 160),
    domicilio: texto('El domicilio', 300),
    correo: z
        .string({ error: 'El correo es obligatorio' })
        .trim()
        .toLowerCase()
        .max(254, { message: 'El correo es demasiado largo' })
        .email({ message: 'El correo no es válido' }),
    telefono: telefono(false),
});

const grados = (campo, limite) =>
    z
        .number({ error: (issue) => (issue.input === undefined ? `${campo} es obligatoria` : `${campo} debe ser un número`) })
        .min(-limite, { message: `${campo} no es válida` })
        .max(limite, { message: `${campo} no es válida` });

export const ubicacionSchema = z.object({
    nombre: opcional('El nombre', 100),
    direccion: texto('La dirección', 200, OBLIGATORIA),
    ciudad: texto('La ciudad', 160, OBLIGATORIA),
    horario: opcional('El horario', 300),
    telefono: telefono(true).optional(),
    latitud: grados('La latitud', 90),
    longitud: grados('La longitud', 180),
    orden,
});
