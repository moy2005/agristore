import { useEffect, useId, useRef } from 'react';
import '../../estilos/dialogo.css';

// Ventana sobre la página; en el celular sube desde abajo. <dialog> se encarga del foco y de lo de atrás.
// `fijo` evita cerrarla por accidente (Escape o tocar fuera). `children` recibe la función que la cierra.
function Dialogo({ titulo, texto, fijo = false, clase = '', alCerrar, children }) {
  const dialogo = useRef(null);
  const id = useId();

  useEffect(() => {
    const actual = dialogo.current;
    actual.showModal();
    return () => actual.close();
  }, []);

  const cerrar = () => dialogo.current?.close();

  return (
    <dialog
      ref={dialogo}
      className={`dialogo ${clase}`.trim()}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={texto ? `${id}-texto` : undefined}
      onClose={alCerrar}
      onCancel={(e) => fijo && e.preventDefault()}
      onPointerDown={(e) => !fijo && e.target === e.currentTarget && cerrar()}
    >
      <div className="dialogo__caja">
        <h2 id={`${id}-titulo`}>{titulo}</h2>
        {texto && <p id={`${id}-texto`}>{texto}</p>}
        {children(cerrar)}
      </div>
    </dialog>
  );
}

export default Dialogo;
