import { Link } from 'react-router-dom';
import FotoViva from '../../lib/escena/FotoViva.jsx';
import '../../estilos/estado.css';

const encuadre = (ancho) => (ancho <= 760 ? { an: 1.3, y: 1.07, bruma: 0.7 } : { an: 0.92, y: 1.01, bruma: 0.7 });

function NotFoundPage() {
  return (
    <section className="perdida">
      <FotoViva nombre="perdida" capa encuadre={encuadre} />
      <div>
        <h1>No encontramos esta página</h1>
        <p>Puede que la dirección esté mal escrita o que la página se haya movido.</p>
        <Link to="/catalog" className="boton">
          Ver catálogo
        </Link>
      </div>
    </section>
  );
}

export default NotFoundPage;
