import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

// Los filtros de una lista viven en la dirección: se conservan al volver y se pueden compartir.
// `con({ estado: 'pagado' })` devuelve la dirección con ese cambio; al filtrar se vuelve a la página 1.
export function useFiltros() {
  const [params, setParams] = useSearchParams();

  const cambiar = useCallback(
    (cambios) => {
      const nuevos = new URLSearchParams(params);
      if (!('page' in cambios)) nuevos.delete('page');
      Object.entries(cambios).forEach(([clave, valor]) => (valor ? nuevos.set(clave, valor) : nuevos.delete(clave)));
      return nuevos;
    },
    [params],
  );

  return {
    // Un valor que no está entre los válidos se ignora
    leer: (clave, validos) => {
      const valor = params.get(clave) || undefined;
      return validos && !validos.includes(valor) ? undefined : valor;
    },
    pagina: Math.max(1, Number.parseInt(params.get('page'), 10) || 1),
    con: (cambios) => ({ search: cambiar(cambios).toString() }),
    poner: (cambios) => setParams(cambiar(cambios), { replace: true, preventScrollReset: true }),
    hay: [...params.keys()].some((clave) => clave !== 'page'),
  };
}
