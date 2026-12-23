/* eslint-disable react-refresh/only-export-components -- proveedor y hook se exportan juntos */
import { crearContextoCrud } from '../lib/crearContextoCrud';

const { Proveedor, usar } = crearContextoCrud({
    ruta: '/faqs',
    rutaLista: '/faqs/todos', // también lo inactivo
    nombres: {
        lista: 'faqs',
        obtenerTodos: 'getFAQs',
        obtener: 'getFAQ',
        crear: 'createFAQ',
        actualizar: 'updateFAQ',
        borrar: 'deleteFAQ',
    },
});

export const FAQProvider = Proveedor;
export const useFAQs = usar;
