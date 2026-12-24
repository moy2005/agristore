import { POR_PAGINA } from '../../consultas/admin';
import { useFiltros } from '../../hooks/useFiltros';
import Paginas from '../tienda/Paginas.jsx';

// «Del 1 al 20 de 149» y las páginas
function PieDeLista({ total }) {
  const { pagina, con } = useFiltros();
  if (total <= POR_PAGINA) return null;
  const desde = (pagina - 1) * POR_PAGINA + 1;
  return (
    <footer className="pie-de-lista">
      <p>
        Del {desde} al {Math.min(total, desde + POR_PAGINA - 1)} de {total}
      </p>
      <Paginas actual={pagina} ultima={Math.ceil(total / POR_PAGINA)} enlace={(n) => con({ page: n > 1 ? n : '' })} />
    </footer>
  );
}

export default PieDeLista;
