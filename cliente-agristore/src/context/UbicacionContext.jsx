/* eslint-disable react-refresh/only-export-components -- proveedor y hook se exportan juntos */
import { crearContextoCrud } from '../lib/crearContextoCrud';

const { Proveedor, usar } = crearContextoCrud({
    ruta: '/ubicaciones',
    rutaLista: '/ubicaciones/todos', // también lo inactivo
    nombres: {
        lista: 'ubicaciones',
        obtenerTodos: 'getUbicaciones',
        obtener: 'getUbicacion',
        crear: 'createUbicacion',
        actualizar: 'updateUbicacion',
        borrar: 'deleteUbicacion',
    },
});

export const UbicacionProvider = Proveedor;
export const useUbicaciones = usar;
