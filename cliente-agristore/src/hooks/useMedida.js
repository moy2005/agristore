import { useEffect, useRef, useState } from 'react';

// Ancho de un elemento, al día aunque cambie la ventana. Es 0 hasta que se mide.
export function useMedida() {
  const ref = useRef(null);
  const [ancho, setAncho] = useState(0);
  useEffect(() => {
    const observador = new ResizeObserver(([entrada]) => {
      const nuevo = Math.round(entrada.contentRect.width);
      // Mientras está oculto mide 0: se conserva el último ancho
      if (nuevo > 0) setAncho(nuevo);
    });
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, []);
  return [ref, ancho];
}
