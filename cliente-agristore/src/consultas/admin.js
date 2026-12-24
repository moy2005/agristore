// Datos del panel de administración. Las claves empiezan con «cuenta»: se olvidan al cerrar la sesión.
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../api/http';
import { createUserRequest, deleteUserRequest, getUserRequest, getUsersRequest, updateUserRequest } from '../api/auth';
import { deleteMessageRequest, getMessagesRequest, markMessageRequest } from '../api/contact';
import { getOrdersRequest, updateOrderStatusRequest } from '../api/orders';
import { createProductRequest, deleteProductRequest, getProductRequest, updateProductRequest } from '../api/products';
import { totalDe } from '../lib/formato';

const ADMIN = ['cuenta', 'admin'];
const MENSAJES = [...ADMIN, 'mensajes'];
const PENDIENTES = [...ADMIN, 'pendientes'];
const CADA_PENDIENTES = 60_000;

export const POR_PAGINA = 20;

const useLista = (clave, pedir, { pagina = 1, ...filtros }, opciones) =>
  useQuery({
    queryKey: [...clave, { pagina, ...filtros }],
    queryFn: async ({ signal }) => {
      const res = await pedir({ ...filtros, page: pagina, limit: POR_PAGINA }, { signal });
      return { lista: res.data, total: totalDe(res) };
    },
    placeholderData: keepPreviousData,
    staleTime: 0, // al volver a una lista se ve lo guardado y se pone al día
    ...opciones,
  });

// Casi todo cambio se nota en otra parte (la tienda, el menú, otra lista): se pide de nuevo lo que esté a la vista
const useCambio = (mutationFn) => {
  const cliente = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => cliente.invalidateQueries() });
};

// Lo mismo, menos la ficha de lo que se acaba de eliminar: ya no existe
const useEliminacion = (id, mutationFn) => {
  const cliente = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => cliente.invalidateQueries({ predicate: ({ queryKey }) => !queryKey.includes(id) }) });
};

// { pedidos, mensajes, porAgotarse }: los números del menú
export const usePendientes = () =>
  useQuery({
    queryKey: PENDIENTES,
    queryFn: async ({ signal }) => (await api.get('/admin/pending', { signal })).data,
    refetchInterval: CADA_PENDIENTES,
  });

// ---------- Inicio y reportes ----------
export const useInicio = () =>
  useQuery({
    queryKey: [...ADMIN, 'inicio'],
    queryFn: async ({ signal }) => (await api.get('/reports/home', { signal })).data,
    staleTime: 0,
    refetchInterval: CADA_PENDIENTES,
  });

// Sin periodo, el servidor elige el que más sirve hoy
export const useReporte = (periodo) =>
  useQuery({
    queryKey: [...ADMIN, 'reporte', periodo ?? ''],
    queryFn: async ({ signal }) => (await api.get('/reports/summary', { params: { periodo }, signal })).data,
    placeholderData: keepPreviousData,
  });

// ---------- Pedidos ----------
export const usePedidos = (filtros) => useLista([...ADMIN, 'pedidos'], getOrdersRequest, filtros);

export const useCambiarEstado = (id) => {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: (estado) => updateOrderStatusRequest(id, estado),
    // También si falla: el cliente pudo cancelarlo mientras tanto
    onSettled: () => cliente.invalidateQueries(),
  });
};

// ---------- Productos ----------
// Para editar siempre se parte de lo que hay ahora en el servidor
const useParaEditar = (clave, pedir, id) =>
  useQuery({ queryKey: [...ADMIN, clave, id], queryFn: async ({ signal }) => (await pedir(id, { signal })).data, enabled: Boolean(id), gcTime: 0 });

export const useProductoParaEditar = (id) => useParaEditar('producto', getProductRequest, id);
export const useGuardarProducto = (id) => useCambio((datos) => (id ? updateProductRequest(id, datos) : createProductRequest(datos)));
export const useEliminarProducto = (id) => useEliminacion(id, () => deleteProductRequest(id));

// ---------- Categorías ----------
export const useGuardarCategoria = (id) => useCambio((datos) => (id ? api.put(`/categories/${id}`, datos) : api.post('/categories', datos)));
export const useOrdenarCategorias = () => useCambio((ids) => api.patch('/categories/order', { ids }));
export const useEliminarCategoria = (id) => useCambio((moverA) => api.delete(`/categories/${id}`, { params: { moverA: moverA || undefined } }));

// ---------- Usuarios ----------
export const useUsuarios = (filtros) => useLista([...ADMIN, 'usuarios'], getUsersRequest, filtros);
export const useUsuario = (id) => useParaEditar('usuario', getUserRequest, id);
export const useCrearUsuario = () => useCambio(createUserRequest);
export const useGuardarUsuario = (id) => useCambio((datos) => updateUserRequest(id, datos));
export const useEliminarUsuario = (id) => useEliminacion(id, () => deleteUserRequest(id));

// ---------- Mensajes ----------
export const useMensajes = (filtros) => useLista(MENSAJES, getMessagesRequest, filtros);

export const useMarcarMensaje = () => {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, leido }) => markMessageRequest(id, leido),
    // En su lugar y sin pedir la lista: al abrir uno en «Sin leer» no debe desaparecer
    onSuccess: (_res, { id, leido }) => {
      cliente.setQueriesData({ queryKey: MENSAJES }, (datos) => datos && { ...datos, lista: datos.lista.map((m) => (m._id === id ? { ...m, leido } : m)) });
      cliente.invalidateQueries({ queryKey: PENDIENTES });
    },
  });
};

export const useEliminarMensaje = () => useCambio((id) => deleteMessageRequest(id));

// ---------- Textos de la tienda: /misiones, /visiones, /faqs, /politicas, /ubicaciones y /redes-sociales ----------
// A diferencia de useContenido, trae también lo que está apagado
export const useTextos = (ruta) =>
  useQuery({ queryKey: [...ADMIN, 'textos', ruta], queryFn: async ({ signal }) => (await api.get(`${ruta}/todos`, { signal })).data, staleTime: 0 });

export const useGuardarTexto = (ruta) => useCambio(({ _id, ...datos }) => (_id ? api.put(`${ruta}/${_id}`, datos) : api.post(ruta, datos)));
export const useEliminarTexto = (ruta) => useCambio((id) => api.delete(`${ruta}/${id}`));
export const useOrdenarTextos = (ruta) => useCambio((ids) => api.patch(`${ruta}/orden`, { ids }));
