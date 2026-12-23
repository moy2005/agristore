import { useEffect, useRef } from 'react';
import Icono from '../../components/ui/Icono.jsx';
import Filtros from './Filtros.jsx';

// Filtros a pantalla completa en el celular. Se aplican al tocarlos; el botón solo cierra y dice cuántos quedan.
function HojaFiltros({ total, alCerrar, ...filtros }) {
  const dialogo = useRef(null);

  useEffect(() => {
    dialogo.current.showModal();
  }, []);

  const cerrar = () => dialogo.current.close();

  return (
    <dialog className="hoja-filtros" ref={dialogo} onClose={alCerrar} aria-labelledby="hoja-filtros-titulo">
      <header>
        <h1 id="hoja-filtros-titulo">Filtrar</h1>
        <button type="button" className="icono-boton" onClick={cerrar} aria-label="Cerrar filtros">
          <Icono nombre="cerrar" tamano={27} />
        </button>
      </header>
      <Filtros {...filtros} />
      <footer>
        <button type="button" className="boton" onClick={cerrar} aria-live="polite">
          {total === undefined ? 'Ver productos' : total === 1 ? 'Ver 1 producto' : `Ver ${total} productos`}
        </button>
      </footer>
    </dialog>
  );
}

export default HojaFiltros;
