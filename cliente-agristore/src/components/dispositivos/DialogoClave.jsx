import { useState } from 'react';
import CampoTexto from '../ui/CampoTexto.jsx';
import Dialogo from '../ui/Dialogo.jsx';

// La clave se ve una sola vez: no se cierra por accidente
function DialogoClave({ nombre, clave, alCerrar }) {
  const [copiada, setCopiada] = useState(null);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(clave);
      setCopiada('Copiada');
    } catch {
      setCopiada('No se pudo copiar: selecciónala y cópiala a mano.');
    }
  };

  return (
    <Dialogo fijo titulo="Guarda esta clave" texto="Solo se muestra una vez. Ponla en tu equipo para que se identifique con tu cuenta." alCerrar={alCerrar}>
      {(cerrar) => (
        <>
          <div className="dialogo__campo">
            <CampoTexto
              etiqueta={`Clave de ${nombre}`}
              value={clave}
              readOnly
              onFocus={(e) => e.target.select()}
              accion={
                <button type="button" onClick={copiar}>
                  Copiar
                </button>
              }
            />
            <p className="campo-texto__nota" role="status">
              {copiada}
            </p>
          </div>
          <div className="dialogo__acciones">
            <button type="button" className="boton" onClick={cerrar}>
              Ya la guardé
            </button>
          </div>
        </>
      )}
    </Dialogo>
  );
}

export default DialogoClave;
