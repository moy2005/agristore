/* eslint-disable react-refresh/only-export-components -- proveedor y hook se exportan juntos */
import { crearContextoCrud } from '../lib/crearContextoCrud';

const { Proveedor, usar } = crearContextoCrud({
    ruta: '/misiones',
    rutaLista: '/misiones/todos', // también lo inactivo
    nombres: {
        lista: 'misiones',
        obtenerTodos: 'getMisiones',
        obtener: 'getMision',
        crear: 'createMision',
        actualizar: 'updateMision',
        borrar: 'deleteMision',
    },
});

export const MisionProvider = Proveedor;
export const useMisiones = usar;
