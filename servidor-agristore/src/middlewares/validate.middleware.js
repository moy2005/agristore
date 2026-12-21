/* Este archivo contiene un middleware que valida los datos enviados por el cliente 
 contra un esquema definido utilizando una librería de validación. 
 Si los datos no cumplen con el esquema, se devuelve un error al cliente; 
 de lo contrario, se permite continuar con la solicitud. */


export const validateSchema = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
        // Se mantiene la respuesta como lista de mensajes, que es lo que espera el cliente
        return res.status(400).json(result.error.issues.map((issue) => issue.message));
    }
    // Solo continúan los campos declarados en el esquema (evita asignación masiva)
    req.body = result.data;
    next();
};


// Valida los parámetros de la URL (?page=…). En Express 5 req.query es de solo lectura,
// así que el resultado validado queda en req.validatedQuery.
export const validateQuery = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.query ?? {});
    if (!result.success) {
        return res.status(400).json({
            message: result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; '),
            code: 'INVALID_QUERY',
        });
    }
    req.validatedQuery = result.data;
    next();
};
