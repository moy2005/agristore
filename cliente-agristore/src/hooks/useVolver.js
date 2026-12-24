import { useLocation } from 'react-router-dom';

// Dirección de la lista con los filtros que tenía cuando se abrió esta ficha
export const useVolver = (lista) => lista + (useLocation().state?.volver ?? '');
