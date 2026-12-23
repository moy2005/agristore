import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import Vision from './vision.model.js';
import { declaracionSchema } from './empresa.schema.js';

export default crearRutasEmpresa({
    ruta: '/visiones',
    Modelo: Vision,
    nombre: 'Visión',
    crearSchema: declaracionSchema,
});
