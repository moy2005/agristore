import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import FAQ from './pregunta.model.js';
import { createFAQSchema, updateFAQSchema } from './preguntas.schema.js';

export default crearRutasEmpresa({
    ruta: '/faqs',
    Modelo: FAQ,
    nombre: 'Pregunta',
    crearSchema: createFAQSchema,
    actualizarSchema: updateFAQSchema,
    conAutor: false,
});
