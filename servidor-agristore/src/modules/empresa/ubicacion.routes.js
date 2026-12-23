import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import Ubicacion from './ubicacion.model.js';
import { ubicacionSchema } from './empresa.schema.js';

export default crearRutasEmpresa({
    ruta: '/ubicaciones',
    Modelo: Ubicacion,
    nombre: 'Ubicación',
    crearSchema: ubicacionSchema,
});
