import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import DatosLegales from './datos-legales.model.js';
import { datosLegalesSchema } from './empresa.schema.js';

export default crearRutasEmpresa({
    ruta: '/datos-legales',
    Modelo: DatosLegales,
    nombre: 'Información legal',
    crearSchema: datosLegalesSchema,
});
