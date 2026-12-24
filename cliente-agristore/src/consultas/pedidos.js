import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cancelOrderRequest, createOrderRequest, getMyOrdersRequest, getOrderRequest } from '../api/orders';
import { totalDe } from '../lib/formato';

// Todo lo de una cuenta empieza con «cuenta»: al cerrar la sesión se olvida de una vez (AuthContext)
const PEDIDOS = ['cuenta', 'pedidos'];
const clavePedido = (id) => ['cuenta', 'pedido', id];

export const useMisPedidos = ({ pagina = 1, porPagina }) =>
  useQuery({
    queryKey: [...PEDIDOS, { pagina, porPagina }],
    queryFn: async ({ signal }) => {
      const res = await getMyOrdersRequest({ page: pagina, limit: porPagina }, { signal });
      return { pedidos: res.data, total: totalDe(res) };
    },
    placeholderData: keepPreviousData,
  });

export const usePedido = (id) =>
  useQuery({ queryKey: clavePedido(id), queryFn: async ({ signal }) => (await getOrderRequest(id, { signal })).data });

export const useCrearPedido = () => {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: async (pedido) => (await createOrderRequest(pedido)).data,
    onSuccess: (pedido) => {
      cliente.invalidateQueries(); // la compra cambió las existencias y la lista de pedidos
      cliente.setQueryData(clavePedido(pedido._id), pedido);
    },
  });
};

export const useCancelarPedido = (id) => {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: async () => (await cancelOrderRequest(id)).data,
    // También si falla: pudo haberse enviado mientras tanto
    onSettled: () => cliente.invalidateQueries(),
  });
};
