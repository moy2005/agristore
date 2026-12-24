import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import LienzoInvernadero from '../../components/invernadero/LienzoInvernadero.jsx';
import Deslizador from '../../components/ui/Deslizador.jsx';
import Interruptor from '../../components/ui/Interruptor.jsx';
import { crearSimulador } from '../../lib/invernadero/simulador';
import { tramo } from '../../lib/escena/curvas';
import { sinMovimiento } from '../../lib/movimiento';

// Lo que se muestra solo al llegar, hasta que la persona toca un control
const GUION = [
  { en: 3.5, orden: { ventana: true } },
  { en: 5.5, orden: { riego: true } },
  { en: 7.4, orden: { ventiladores: 70 } },
];

const Control = ({ nombre, valor, activo, alCambiar }) => (
  <div className="control">
    <span>
      <b>{nombre}</b>
      <span>{valor}</span>
    </span>
    <Interruptor activo={activo} alCambiar={alCambiar} aria-label={nombre} />
  </div>
);

// Escena de "Tu invernadero": el dibujo ocupa todo y el panel de ejemplo lo controla
function EscenaControl({ children }) {
  const seccion = useRef(null);
  const texto = useRef(null);
  const panel = useRef(null);
  const redibujar = useRef(null);
  const [simulador] = useState(() => crearSimulador());
  const [orden, setOrden] = useState({ ...simulador.orden });
  const [lecturas, setLecturas] = useState(simulador.lecturas);
  const guion = useRef(GUION);

  // Sin animaciones se muestra el resultado desde el principio
  useLayoutEffect(() => {
    if (!sinMovimiento()) return;
    Object.assign(simulador.orden, { ventana: true, riego: true, ventiladores: 70 });
    simulador.asentar();
    setOrden({ ...simulador.orden });
    setLecturas(simulador.lecturas());
  }, [simulador]);

  const aplicar = (cambio) => {
    Object.assign(simulador.orden, cambio);
    setOrden({ ...simulador.orden });
  };
  const pedir = (cambio) => {
    guion.current = [];
    aplicar(cambio);
  };

  useEffect(() => {
    redibujar.current?.();
  }, [orden]);

  // El invernadero queda en el hueco que dejan el texto y el panel
  const vista = (W, H) => {
    const caja = seccion.current.getBoundingClientRect();
    const deTexto = texto.current.getBoundingClientRect();
    const dePanel = panel.current.getBoundingClientRect();
    if (dePanel.top > deTexto.bottom) {
      const [arriba, abajo] = [deTexto.bottom - caja.top + 22, dePanel.top - caja.top - 26];
      const FO = Math.min((abajo - arriba) * 1.354, W * 0.86);
      const piso = (abajo + arriba) / 2 + (FO * 1.44) / 1.95 / 2;
      return { VX: W / 2, HO: piso - (0.8 * FO) / 1.95, FO };
    }
    const [izquierda, derecha] = [deTexto.right - caja.left, dePanel.left - caja.left];
    const FO = Math.min(H * 0.634, (derecha - izquierda) * 1.08);
    return { VX: (izquierda + derecha) / 2 - W * 0.012, HO: H * 0.569, FO };
  };

  const escena = (t, dt) => {
    if (t === null) simulador.asentar();
    else simulador.avanzar(dt);
    const s = t ?? 10;
    return {
      ...simulador.estado,
      t: s,
      sol: tramo(s, 0.1, 1.6, (x) => x),
      crece: tramo(s, 0.1, 2.2, (x) => x),
      casa: tramo(s, 0.75, 1.9, (x) => x),
      senal: tramo(s, 2.6, 0.6, (x) => x),
    };
  };

  const alDibujar = (t) => {
    if (t !== null && guion.current.length && t > guion.current[0].en) {
      aplicar(guion.current[0].orden);
      guion.current = guion.current.slice(1);
    }
    const nuevas = simulador.lecturas();
    setLecturas((previas) => (Object.keys(nuevas).every((k) => nuevas[k] === previas[k]) ? previas : nuevas));
  };

  return (
    <section className="control-escena sobre-oscuro" ref={seccion}>
      <LienzoInvernadero vista={vista} escena={escena} alDibujar={alDibujar} control={redibujar} />
      <div className="control-escena__velo" />
      <div className="control-escena__texto" ref={texto}>
        {children}
      </div>

      <section className="panel-ejemplo" ref={panel} aria-label="Panel de ejemplo">
        <header>
          <h2>Invernadero norte</h2>
          <span className="etiqueta-ejemplo">Ejemplo</span>
        </header>
        <dl>
          <div>
            <dt>Temperatura</dt>
            <dd>
              {lecturas.temperatura}
              <small> °C</small>
            </dd>
          </div>
          <div>
            <dt>Humedad</dt>
            <dd>
              {lecturas.humedad}
              <small> %</small>
            </dd>
          </div>
          <div>
            <dt>Suelo</dt>
            <dd>
              {lecturas.suelo}
              <small> %</small>
            </dd>
          </div>
        </dl>
        <Control nombre="Ventana" valor={orden.ventana ? 'Abierta' : 'Cerrada'} activo={orden.ventana} alCambiar={(ventana) => pedir({ ventana })} />
        <Control nombre="Riego" valor={orden.riego ? 'Activo' : 'Inactivo'} activo={orden.riego} alCambiar={(riego) => pedir({ riego })} />
        <label className="control">
          <span>
            <b>Ventiladores</b>
            <span>{orden.ventiladores ? `${orden.ventiladores} %` : 'Apagados'}</span>
          </span>
          <Deslizador
            valor={orden.ventiladores}
            texto={orden.ventiladores ? `${orden.ventiladores} %` : 'Apagados'}
            aria-label="Ventiladores"
            alMover={(ventiladores) => pedir({ ventiladores })}
          />
        </label>
      </section>
    </section>
  );
}

export default EscenaControl;
