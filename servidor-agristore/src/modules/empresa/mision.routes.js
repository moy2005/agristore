import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import Mision from './mision.model.js';
import { declaracionSchema } from './empresa.schema.js';

export default crearRutasEmpresa({
    ruta: '/misiones',
    Modelo: Mision,
    nombre: 'Misión',
    crearSchema: declaracionSchema,
});
