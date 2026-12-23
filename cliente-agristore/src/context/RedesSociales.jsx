/* eslint-disable react-refresh/only-export-components -- proveedor y hook se exportan juntos */
import { crearContextoCrud } from '../lib/crearContextoCrud';

const { Proveedor, usar } = crearContextoCrud({
    ruta: '/redes-sociales',
    rutaLista: '/redes-sociales/todos', // también lo inactivo
    nombres: {
        lista: 'redesSociales',
        obtenerTodos: 'getRedesSociales',
        obtener: 'getRedSocial',
        crear: 'createRedSocial',
        actualizar: 'updateRedSocial',
        borrar: 'deleteRedSocial',
    },
});

export const RedesSocialesProvider = Proveedor;
export const useRedesSociales = usar;
