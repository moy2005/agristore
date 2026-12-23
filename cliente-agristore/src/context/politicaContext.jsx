/* eslint-disable react-refresh/only-export-components -- proveedor y hook se exportan juntos */
import { crearContextoCrud } from '../lib/crearContextoCrud';

const { Proveedor, usar } = crearContextoCrud({
    ruta: '/politicas',
    rutaLista: '/politicas/todos', // también lo inactivo
    nombres: {
        lista: 'politicas',
        obtenerTodos: 'getPoliticas',
        obtener: 'getPolitica',
        crear: 'createPolitica',
        actualizar: 'updatePolitica',
        borrar: 'deletePolitica',
    },
});

export const PoliticaProvider = Proveedor;
export const usePoliticas = usar;
