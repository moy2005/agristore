import { crearRutasEmpresa } from '../../libs/crud-empresa.js';
import RedesSociales from './red-social.model.js';
import { createRedSocialSchema } from './redes-sociales.schema.js';

export default crearRutasEmpresa({
    ruta: '/redes-sociales',
    Modelo: RedesSociales,
    nombre: 'Red social',
    crearSchema: createRedSocialSchema,
});
