import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import Vision from './vision.model.js';
import { createVisionSchema, updateVisionSchema } from './vision.schema.js';

export default crearRutasEmpresa({
    ruta: '/visiones',
    Modelo: Vision,
    nombre: 'Visión',
    crearSchema: createVisionSchema,
    actualizarSchema: updateVisionSchema,
});
