import { useEffect, useRef } from 'react';

// En el celular las pestañas se deslizan: deja a la vista la elegida
export function usePestanaVisible(actual) {
  const barra = useRef(null);
  useEffect(() => {
    const elegida = barra.current.querySelector('[aria-current]');
    if (!elegida) return;
    const caja = barra.current.getBoundingClientRect();
    const { left, width } = elegida.getBoundingClientRect();
    barra.current.scrollLeft += left - caja.left - (caja.width - width) / 2;
  }, [actual]);
  return barra;
}
