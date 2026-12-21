// Utilidades compartidas para listados: validación de ObjectId y paginación.
//
// Los listados que usaba el cliente devuelven un arreglo; para no romperlo, la paginación
// es opcional: con ?page o ?limit se pagina y el total va en la cabecera X-Total-Count.

import { z } from 'zod';

export const objectIdRule = (campo = 'Identificador') =>
    z.string({ error: `${campo} es requerido` }).regex(/^[a-f\d]{24}$/i, { message: `${campo} no válido` });

export const paginacionSchema = {
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
};

// Sin page ni limit se devuelve hasta `maxSinPaginar` documentos (protección)
export const resolverPaginacion = ({ page, limit }, { porDefecto = 20, maxSinPaginar = 500 } = {}) => {
    if (page === undefined && limit === undefined) return { paginado: false, skip: 0, limit: maxSinPaginar };
    const size = limit ?? porDefecto;
    return { paginado: true, skip: ((page ?? 1) - 1) * size, limit: size, page: page ?? 1 };
};

export const enviarPagina = (res, items, total, pag) => {
    res.set('X-Total-Count', String(total));
    if (pag.paginado) {
        res.set('X-Page', String(pag.page));
        res.set('X-Per-Page', String(pag.limit));
    }
    res.json(items);
};
