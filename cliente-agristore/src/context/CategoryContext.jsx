/* eslint-disable react-refresh/only-export-components -- proveedor y hook se exportan juntos */
import { crearContextoCrud } from '../lib/crearContextoCrud';

const { Proveedor, usar } = crearContextoCrud({
    ruta: '/categories',
    nombres: {
        lista: 'categories',
        obtenerTodos: 'getCategories',
        obtener: 'getCategory',
        crear: 'createCategory',
        actualizar: 'updateCategory',
        borrar: 'deleteCategory',
    },
});

export const CategoryProvider = Proveedor;
export const useCategories = usar;
