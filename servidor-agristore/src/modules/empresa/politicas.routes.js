import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import Politica from './politica.model.js';
import { politicaSchema } from './empresa.schema.js';

export default crearRutasEmpresa({
    ruta: '/politicas',
    Modelo: Politica,
    nombre: 'Política',
    crearSchema: politicaSchema,
});
