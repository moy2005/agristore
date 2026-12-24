import { useEffect, useRef, useState } from 'react';
import { crearSimulador } from '../../lib/invernadero/simulador';
import LienzoInvernadero from '../invernadero/LienzoInvernadero.jsx';

const FINAL = { sol: 1, crece: 1, casa: 1 };

// El invernadero dibujado como está el equipo. Los cambios se animan; sin conexión queda quieto y apagado de color.
function EscenaEquipo({ controles, conectado, vista }) {
  const { ventana, riego } = controles;
  const ventiladores = controles.ventiladores.activo ? controles.ventiladores.velocidad : 0;
  const redibujar = useRef(null);
  const [simulador] = useState(() => {
    const s = crearSimulador({ ventana, riego, ventiladores });
    s.asentar();
    return s;
  });

  useEffect(() => {
    Object.assign(simulador.orden, { ventana, riego, ventiladores });
    redibujar.current?.();
  }, [simulador, ventana, riego, ventiladores]);

  const escena = (t, dt) => {
    if (t === null) simulador.asentar();
    else simulador.avanzar(dt);
    return { ...simulador.estado, ...FINAL, t: t ?? 0, senal: conectado ? 1 : 0 };
  };

  return <LienzoInvernadero vista={vista} escena={escena} control={redibujar} fijo={!conectado} data-desconectado={!conectado || undefined} />;
}

export default EscenaEquipo;
