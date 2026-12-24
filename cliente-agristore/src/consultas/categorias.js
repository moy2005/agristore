import { useQuery } from '@tanstack/react-query';
import api from '../api/http';

export const CATEGORIAS = ['categorias'];
const NINGUNA = [];

// Todas las categorías, en su orden. `cargado` avisa que ya respondió el servidor, con datos o con error:
// las usan el pie, el inicio y el catálogo, que funcionan también sin ellas.
export const useCategorias = () => {
  const { data, error, refetch, isFetched } = useQuery({
    queryKey: CATEGORIAS,
    queryFn: async ({ signal }) => (await api.get('/categories', { signal })).data,
    staleTime: 5 * 60_000,
  });
  return { categorias: data ?? NINGUNA, cargado: isFetched, consulta: { data, error, refetch } };
};
