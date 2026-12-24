import { useEffect, useRef, useState } from 'react';
import { controlesDe } from '../../lib/invernadero/equipo';
import Deslizador from '../ui/Deslizador.jsx';
import Interruptor from '../ui/Interruptor.jsx';

const ESPERA_MS = 400; // al soltar la barra, por si se sigue moviendo

const Fila = ({ nombre, texto, activo, disabled, alCambiar, children }) => (
  <div className="controles__fila">
    <div>
      <b>{nombre}</b>
      <span role="status">{texto}</span>
    </div>
    <Interruptor grande activo={activo} alCambiar={alCambiar} disabled={disabled} aria-label={nombre} />
    {children}
  </div>
);

// Mientras se mueve, la barra enseña el valor elegido; el equipo lo recibe al soltarla
function Velocidad({ valor, disabled, alElegir }) {
  const [moviendo, setMoviendo] = useState(null);
  const espera = useRef(0);
  useEffect(() => () => clearTimeout(espera.current), []);

  const mover = (nuevo) => {
    setMoviendo(nuevo);
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      setMoviendo(null);
      alElegir(nuevo);
    }, ESPERA_MS);
  };

  return (
    <Deslizador
      grande
      paso={5}
      valor={moviendo ?? valor}
      texto={(moviendo ?? valor) ? `${moviendo ?? valor} %` : 'Apagados'}
      alMover={mover}
      disabled={disabled}
      aria-label="Velocidad de los ventiladores"
    />
  );
}

function Controles({ estado, conectado, mostrado, enCamino, pedir, children }) {
  const { ventana, riego, ventiladores: v } = mostrado;
  const sinDatos = !estado;
  const antes = estado && !conectado ? 'Estaba ' : '';

  const decir = (control, haciendo, ahora) => {
    if (enCamino[control]) return haciendo;
    if (sinDatos) return 'Sin datos todavía';
    return antes ? `${control === 'ventiladores' ? 'Estaban' : 'Estaba'} ${ahora.toLowerCase()}` : ahora;
  };

  const deVentiladores = () => {
    if (!v.activo) return 'Apagados';
    return v.velocidad ? `Al ${v.velocidad} %` : 'Encendidos';
  };
  const cambiandoVentiladores = () => {
    if (!v.activo) return 'Apagando…';
    return controlesDe(estado).ventiladores.activo ? `Ajustando al ${v.velocidad} %…` : 'Encendiendo…';
  };

  return (
    <section className="controles" aria-label="Controles">
      {children}
      <Fila
        nombre="Ventana"
        texto={decir('ventana', ventana ? 'Abriendo…' : 'Cerrando…', ventana ? 'Abierta' : 'Cerrada')}
        activo={ventana}
        disabled={sinDatos}
        alCambiar={(valor) => pedir('ventana', valor)}
      />
      <Fila
        nombre="Riego"
        texto={decir('riego', riego ? 'Activando…' : 'Desactivando…', riego ? 'Activo' : 'Inactivo')}
        activo={riego}
        disabled={sinDatos}
        alCambiar={(valor) => pedir('riego', valor)}
      />
      <Fila
        nombre="Ventiladores"
        texto={decir('ventiladores', cambiandoVentiladores(), deVentiladores())}
        activo={v.activo}
        disabled={sinDatos}
        alCambiar={(activo) => pedir('ventiladores', { activo })}
      >
        <Velocidad
          valor={v.activo ? v.velocidad : 0}
          disabled={sinDatos}
          alElegir={(velocidad) => pedir('ventiladores', velocidad ? { activo: true, velocidad } : { activo: false })}
        />
      </Fila>
    </section>
  );
}

export default Controles;
