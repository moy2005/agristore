import { QueryClient } from '@tanstack/react-query';

// Datos ya vistos se muestran al instante y se renuevan por detrás pasado un minuto
export const consultas = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      // Reintentar solo sirve si falló la red o el servidor, no si el pedido estaba mal
      retry: (intentos, error) => intentos < 1 && !(error.response?.status < 500),
    },
  },
});
