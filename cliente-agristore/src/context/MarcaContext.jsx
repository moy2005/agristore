/* eslint-disable react-refresh/only-export-components -- proveedor y hook se exportan juntos */
import { crearContextoCrud } from '../lib/crearContextoCrud';

const { Proveedor, usar } = crearContextoCrud({
    ruta: '/marcas',
    nombres: {
        lista: 'marcas',
        obtenerTodos: 'getMarcas',
        obtener: 'getMarca',
        crear: 'createMarca',
        actualizar: 'updateMarca',
        borrar: 'deleteMarca',
    },
});

export const MarcaProvider = Proveedor;
export const useMarcas = usar;
