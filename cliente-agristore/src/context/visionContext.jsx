/* eslint-disable react-refresh/only-export-components -- proveedor y hook se exportan juntos */
import { crearContextoCrud } from '../lib/crearContextoCrud';

const { Proveedor, usar } = crearContextoCrud({
    ruta: '/visiones',
    rutaLista: '/visiones/todos', // también lo inactivo
    nombres: {
        lista: 'visiones',
        obtenerTodos: 'getVisiones',
        obtener: 'getVision',
        crear: 'createVision',
        actualizar: 'updateVision',
        borrar: 'deleteVision',
    },
});

export const VisionProvider = Proveedor;
export const useVisiones = usar;
