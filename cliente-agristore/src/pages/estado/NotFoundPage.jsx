import { Link } from 'react-router-dom';
import { FaSeedling } from 'react-icons/fa';
import '../../styles/tienda.css';

function NotFoundPage() {
  return (
    <section className="tienda-pagina">
      <div className="tienda-vacio">
        <FaSeedling aria-hidden="true" />
        <h1>Esta página no existe</h1>
        <p>Puede que el enlace esté mal escrito o que la página se haya movido.</p>
        <Link to="/catalog" className="tienda-boton">Ver el catálogo</Link>
      </div>
    </section>
  );
}

export default NotFoundPage;
