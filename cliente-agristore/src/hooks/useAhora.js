import { useEffect, useState } from 'react';

// La hora, puesta al día cada cierto tiempo, para textos como «hace 14 minutos»
export function useAhora(cadaMs) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), cadaMs);
    return () => clearInterval(reloj);
  }, [cadaMs]);
  return ahora;
}
