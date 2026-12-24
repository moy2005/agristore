import { useState } from 'react';
import { mensajeDeError } from '../../lib/formato';
import Dialogo from './Dialogo.jsx';

// Pregunta antes de algo que no se puede deshacer. `alConfirmar` hace el trabajo; si falla, el motivo
// se lee aquí mismo y se puede intentar otra vez.
function Confirmar({ titulo, texto, si, no = 'Volver', haciendo, peligro = false, alConfirmar, alCerrar }) {
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState(null);

  const confirmar = async (cerrar) => {
    setOcupado(true);
    setFallo(null);
    try {
      await alConfirmar();
      cerrar();
    } catch (error) {
      setFallo(mensajeDeError(error, 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.'));
      setOcupado(false);
    }
  };

  return (
    <Dialogo titulo={titulo} texto={texto} fijo={ocupado} alCerrar={alCerrar}>
      {(cerrar) => (
        <>
          {fallo && (
            <p className="nota-error" role="alert">
              {fallo}
            </p>
          )}
          <div className="dialogo__acciones">
            <button type="button" className="boton-contorno boton-contorno--grande" onClick={cerrar} disabled={ocupado}>
              {no}
            </button>
            <button type="button" className={peligro ? 'boton boton--peligro' : 'boton'} onClick={() => confirmar(cerrar)} disabled={ocupado}>
              {ocupado ? haciendo : si}
            </button>
          </div>
        </>
      )}
    </Dialogo>
  );
}

export default Confirmar;
