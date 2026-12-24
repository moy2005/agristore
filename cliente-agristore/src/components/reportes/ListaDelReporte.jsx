import { useState } from 'react';
import { Tabla } from '../admin/Tabla.jsx';

const AL_PRINCIPIO = 12;

// Tabla que empieza con los primeros y se abre completa cuando hace falta
function ListaDelReporte({ titulo, nota, tipo, columnas, filas, todos, children }) {
  const [completa, setCompleta] = useState(false);
  return (
    <section className="reporte__tabla">
      <h2>{titulo}</h2>
      {nota && <p className="reporte__nota">{nota}</p>}
      <Tabla tipo={tipo} etiqueta={titulo} columnas={columnas}>
        {(completa ? filas : filas.slice(0, AL_PRINCIPIO)).map(children)}
      </Tabla>
      {filas.length > AL_PRINCIPIO && (
        <button type="button" className="boton-contorno reporte__mas" onClick={() => setCompleta(!completa)}>
          {completa ? `Ver solo ${AL_PRINCIPIO}` : `Ver ${todos} (${filas.length})`}
        </button>
      )}
    </section>
  );
}

export default ListaDelReporte;
