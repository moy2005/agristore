import { useCallback, useEffect } from 'react';
import { useBeforeUnload, useBlocker } from 'react-router-dom';
import Dialogo from '../ui/Dialogo.jsx';

// Avisa antes de salir de un formulario con cambios sin guardar
function SinGuardar({ activo }) {
  const bloqueo = useBlocker(({ currentLocation, nextLocation }) => activo && currentLocation.pathname !== nextLocation.pathname);

  useBeforeUnload(
    useCallback(
      (e) => {
        if (activo) e.preventDefault();
      },
      [activo],
    ),
  );

  // Se guardó mientras se preguntaba
  useEffect(() => {
    if (!activo && bloqueo.state === 'blocked') bloqueo.proceed();
  }, [activo, bloqueo]);

  if (bloqueo.state !== 'blocked') return null;
  return (
    <Dialogo titulo="¿Salir sin guardar?" texto="Se perderá lo que cambiaste en esta página." alCerrar={() => bloqueo.state === 'blocked' && bloqueo.reset()}>
      {(cerrar) => (
        <div className="dialogo__acciones">
          <button type="button" className="boton-contorno boton-contorno--grande" onClick={() => bloqueo.proceed()}>
            Salir sin guardar
          </button>
          <button type="button" className="boton" onClick={cerrar}>
            Seguir editando
          </button>
        </div>
      )}
    </Dialogo>
  );
}

export default SinGuardar;
