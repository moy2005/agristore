import { Link } from 'react-router-dom';
import { FaLock } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import '../../styles/tienda.css';

function AccessDeniedPage() {
  const { user } = useAuth();
  const inicio = user?.role === 'admin' ? '/admin' : '/cuenta';
  return (
    <section className="tienda-pagina">
      <div className="tienda-vacio">
        <FaLock aria-hidden="true" />
        <h1>No tienes acceso a esta sección</h1>
        <p>Tu cuenta no tiene permiso para ver esta página.</p>
        <Link to={inicio} className="tienda-boton">Ir a mi cuenta</Link>
      </div>
    </section>
  );
}

export default AccessDeniedPage;
