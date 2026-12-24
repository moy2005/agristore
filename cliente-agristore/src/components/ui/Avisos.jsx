import { useEffect, useState, useSyncExternalStore } from 'react';
import { cerrarAviso, leerAvisos, suscribir } from '../../lib/avisos';
import Icono from './Icono.jsx';
import '../../estilos/avisos.css';

const DURACION_MS = 4500;
const DURACION_LARGA_MS = 8000; // errores y avisos con un botón: hay más que leer o decidir

function Aviso({ id, tipo, texto, accion }) {
  const [detenido, setDetenido] = useState(false);

  useEffect(() => {
    if (detenido) return undefined;
    const reloj = setTimeout(() => cerrarAviso(id), tipo === 'error' || accion ? DURACION_LARGA_MS : DURACION_MS);
    return () => clearTimeout(reloj);
  }, [id, tipo, accion, detenido]);

  return (
    <li
      className={`aviso aviso--${tipo}`}
      onPointerEnter={() => setDetenido(true)}
      onPointerLeave={() => setDetenido(false)}
      onFocus={() => setDetenido(true)}
      onBlur={() => setDetenido(false)}
    >
      <p>{texto}</p>
      {accion && (
        <button
          type="button"
          className="aviso__accion"
          onClick={() => {
            accion.alPulsar();
            cerrarAviso(id);
          }}
        >
          {accion.texto}
        </button>
      )}
      <button type="button" className="aviso__cerrar" onClick={() => cerrarAviso(id)} aria-label="Cerrar aviso">
        <Icono nombre="cerrar" tamano={20} />
      </button>
    </li>
  );
}

// La lista existe siempre: así los lectores de pantalla anuncian lo que se agrega
function Avisos() {
  const avisos = useSyncExternalStore(suscribir, leerAvisos, leerAvisos);
  return (
    <ul className="avisos" aria-live="polite" aria-label="Avisos">
      {avisos.map((aviso) => (
        <Aviso key={aviso.id} {...aviso} />
      ))}
    </ul>
  );
}

export default Avisos;
