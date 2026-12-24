import { useState } from 'react';
import Confirmar from '../ui/Confirmar.jsx';

// Último bloque de una ficha: qué pasa al eliminar, y la pregunta antes de hacerlo
function Eliminar({ titulo, texto, pregunta, alConfirmar }) {
  const [preguntando, setPreguntando] = useState(false);
  return (
    <section className="bloque linea-accion">
      <div>
        <h2>{titulo}</h2>
        <p>{texto}</p>
      </div>
      <button type="button" className="enlace enlace--peligro" onClick={() => setPreguntando(true)}>
        Eliminar
      </button>
      {preguntando && (
        <Confirmar titulo={pregunta} texto={`${texto} No se puede deshacer.`} si="Eliminar" haciendo="Eliminando…" peligro alConfirmar={alConfirmar} alCerrar={() => setPreguntando(false)} />
      )}
    </section>
  );
}

export default Eliminar;
