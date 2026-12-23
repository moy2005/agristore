import { useQuery } from '@tanstack/react-query';
import api from '../api/http';

// Textos de la tienda que se editan en el panel: /misiones, /visiones, /faqs, /politicas,
// /ubicaciones y /redes-sociales. Solo llega lo activo, ya en su orden.
export const useContenido = (ruta) =>
  useQuery({
    queryKey: ['contenido', ruta],
    queryFn: async ({ signal }) => (await api.get(ruta, { signal })).data,
    staleTime: 5 * 60_000,
  });
