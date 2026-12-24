import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  cambiarDispositivoRequest,
  crearDispositivoRequest,
  generarClaveDispositivoRequest,
  getDispositivosRequest,
  getDispositivosUsuarioRequest,
  getGraficaRequest,
  getHistorialRequest,
  getUltimoEstadoRequest,
  quitarDispositivoRequest,
} from '../api/iot';
import { useAuth } from '../context/AuthContext';
import { totalDe } from '../lib/formato';

// Las consultas periódicas se detienen solas con la pestaña oculta
const CADA_ESTADO = 3000;
const CADA_LISTA = 15_000;
const CADA_GRAFICA = 5 * 60_000;
const POR_PAGINA = 50;

const DISPOSITIVOS = ['cuenta', 'dispositivos'];
export const claveEstado = (mac) => ['cuenta', 'estado', mac];
export const claveMovimientos = (mac) => ['cuenta', 'movimientos', mac];

// El servidor dice cuánto hace que reportó el equipo; se le suma lo que pase desde que llegó la respuesta
const conRecibido = (estado) => estado && { ...estado, recibido: Date.now() };

// Los de la cuenta; para quien administra, los de todas
export const useDispositivos = (opciones) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: DISPOSITIVOS,
    queryFn: async ({ signal }) => {
      const { data } = await (user.role === 'admin' ? getDispositivosRequest({ signal }) : getDispositivosUsuarioRequest(user.id, { signal }));
      return data.map((d) => ({ ...d, estado: conRecibido(d.estado) }));
    },
    enabled: Boolean(user),
    refetchInterval: CADA_LISTA,
    ...opciones,
  });
};

// Dónde está la lista y cómo se llama, según la cuenta
export const useListaDeEquipos = () => (useAuth().user?.role === 'admin' ? ['Dispositivos', '/admin/dispositivos'] : ['Mis dispositivos', '/cuenta/dispositivos']);

// Uno de la lista: `data` es null si no está en la cuenta
export const useDispositivo = (mac) =>
  useDispositivos({ refetchInterval: false, select: (lista) => lista.find((d) => d.macAddress === mac) ?? null });

export const useEstado = (mac) =>
  useQuery({
    queryKey: claveEstado(mac),
    queryFn: async ({ signal }) => conRecibido((await getUltimoEstadoRequest(mac, { signal })).data),
    refetchInterval: CADA_ESTADO,
    staleTime: 0,
    retry: false,
  });

export const useGrafica = (mac) =>
  useQuery({
    queryKey: ['cuenta', 'grafica', mac],
    queryFn: async ({ signal }) => (await getGraficaRequest(mac, { signal })).data,
    refetchInterval: CADA_GRAFICA,
  });

export const useMovimientosDesde = (mac, desde, limite) =>
  useQuery({
    queryKey: [...claveMovimientos(mac), { desde, limite }],
    queryFn: async ({ signal }) => (await getHistorialRequest(mac, { desde, page: 1, limit: limite }, { signal })).data,
    refetchInterval: CADA_LISTA,
  });

export const useHistorial = (mac, accion) =>
  useInfiniteQuery({
    queryKey: [...claveMovimientos(mac), { accion }],
    queryFn: async ({ pageParam, signal }) => {
      const res = await getHistorialRequest(mac, { accion, page: pageParam, limit: POR_PAGINA }, { signal });
      return { movimientos: res.data, total: totalDe(res), pagina: pageParam };
    },
    initialPageParam: 1,
    getNextPageParam: ({ pagina, total }) => (pagina * POR_PAGINA < total ? pagina + 1 : undefined),
    placeholderData: keepPreviousData,
  });

const useCambio = (mutationFn) => {
  const cliente = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => cliente.invalidateQueries({ queryKey: DISPOSITIVOS }) });
};

export const useAgregarDispositivo = () => useCambio(async (datos) => (await crearDispositivoRequest(datos)).data);
export const useRenombrar = (id) => useCambio(async (name) => (await cambiarDispositivoRequest(id, { name })).data);
export const useGenerarClave = (id) => useCambio(async () => (await generarClaveDispositivoRequest(id)).data.clave);
export const useQuitarDispositivo = (id) => useCambio(() => quitarDispositivoRequest(id));
