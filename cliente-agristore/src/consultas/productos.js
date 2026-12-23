import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { addReviewRequest, getProductRequest, getProductsRequest } from '../api/products';
import { totalDe } from '../lib/formato';

const listado = (params) =>
  queryOptions({
    queryKey: ['productos', params],
    queryFn: async ({ signal }) => {
      const res = await getProductsRequest(params, { signal });
      return { productos: res.data, total: totalDe(res) };
    },
  });

// Lista de productos con los filtros del API. `conservar` mantiene la anterior mientras llega la nueva.
export const useProductos = (params, { conservar = false, ...opciones } = {}) =>
  useQuery({ ...listado(params), ...(conservar && { placeholderData: keepPreviousData }), ...opciones });

const IDS_POR_PETICION = 30; // tope del API

// Precio y existencias de ahora de esos productos. Los que ya no existen no vienen.
export const pedirPorIds = async (ids, signal) => {
  const grupos = [];
  for (let i = 0; i < ids.length; i += IDS_POR_PETICION) grupos.push(ids.slice(i, i + IDS_POR_PETICION));
  const respuestas = await Promise.all(
    grupos.map((grupo) => getProductsRequest({ ids: grupo.join(','), page: 1, limit: IDS_POR_PETICION }, { signal })),
  );
  return respuestas.flatMap((res) => res.data);
};

// Para el carrito: nunca se responde con datos guardados
export const useProductosPorIds = (ids) =>
  useQuery({
    queryKey: ['productos-por-id', ids],
    queryFn: ({ signal }) => pedirPorIds(ids, signal),
    enabled: ids.length > 0,
    staleTime: Infinity,
    gcTime: 0,
  });

const claveProducto = (id) => ['producto', id];

export const useProducto = (id) =>
  useQuery({ queryKey: claveProducto(id), queryFn: async ({ signal }) => (await getProductRequest(id, { signal })).data });

export const useResenar = (id) => {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (resena) => addReviewRequest(id, resena),
    onSuccess: () => cliente.invalidateQueries({ queryKey: claveProducto(id) }),
  });
};
