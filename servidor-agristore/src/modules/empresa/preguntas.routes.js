import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import FAQ from './pregunta.model.js';
import { preguntaSchema } from './empresa.schema.js';

export default crearRutasEmpresa({
    ruta: '/faqs',
    Modelo: FAQ,
    nombre: 'Pregunta',
    crearSchema: preguntaSchema,
    conAutor: false,
});
