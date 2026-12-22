import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import Mision from './mision.model.js';
import { createMisionSchema, updateMisionSchema } from './mision.schema.js';

export default crearRutasEmpresa({
    ruta: '/misiones',
    Modelo: Mision,
    nombre: 'Misión',
    crearSchema: createMisionSchema,
    actualizarSchema: updateMisionSchema,
});
