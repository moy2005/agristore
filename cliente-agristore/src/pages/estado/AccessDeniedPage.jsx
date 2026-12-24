import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import FotoViva from '../../lib/escena/FotoViva.jsx';
import '../../estilos/estado.css';

const encuadre = (W, H) => ({ an: Math.max(1.06, (2 * H) / W), x: 0.47, y: W <= 760 ? 1.12 : 1.03, fza: 0.62 });

function AccessDeniedPage() {
  const { user } = useAuth();
  const [destino, texto] = user?.role === 'admin' ? ['/admin', 'Ir a administración'] : ['/cuenta', 'Ir a mi cuenta'];
  return (
    <section className="perdida">
      <FotoViva nombre="campo" encuadre={encuadre} />
      <div>
        <h1>No tienes acceso a esta página</h1>
        <p>Tu cuenta no tiene permiso para verla.</p>
        <Link to={destino} className="boton">
          {texto}
        </Link>
      </div>
    </section>
  );
}

export default AccessDeniedPage;
