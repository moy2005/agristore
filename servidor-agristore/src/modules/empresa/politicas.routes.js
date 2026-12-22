import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import Politica from './politica.model.js';
import { createPoliticaSchema, updatePoliticaSchema } from './politicas.schema.js';

export default crearRutasEmpresa({
    ruta: '/politicas',
    Modelo: Politica,
    nombre: 'Política',
    crearSchema: createPoliticaSchema,
    actualizarSchema: updatePoliticaSchema,
});
