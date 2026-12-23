import { Link } from 'react-router-dom';
import FormularioContacto from '../../components/info/FormularioContacto.jsx';
import Icono from '../../components/ui/Icono.jsx';
import { useContenido } from '../../consultas/contenido';
import { useAuth } from '../../context/AuthContext';
import FotoViva from '../../lib/escena/FotoViva.jsx';
import '../../estilos/contacto.css';

const encuadre = (W, H) => ({ an: (1.178 * H) / W, y: 1.045 });

function ContactoPage() {
  const { user } = useAuth();
  const { data: ubicaciones } = useContenido('/ubicaciones');
  const { data: redes } = useContenido('/redes-sociales');

  const atajos = [
    ['/preguntas-frecuentes', 'Preguntas frecuentes', 'Envíos, cuenta e invernadero'],
    user?.role !== 'admin' && ['/cuenta/pedidos', 'Mis pedidos', 'Revisa o cancela una compra'],
    ubicaciones?.length > 0 && ['/location', 'Ubicación', 'Dirección y horario'],
  ].filter(Boolean);

  return (
    <section className="contacto">
      <div className="contacto__entrada">
        <h1>Escríbenos</h1>
        <p>Te respondemos al correo que nos dejes.</p>
        <FotoViva nombre="sobre" capa encuadre={encuadre} />
      </div>
      <FormularioContacto />
      <div className="contacto__atajos">
        <ul>
          {atajos.map(([a, titulo, detalle]) => (
            <li key={a}>
              <Link to={a}>
                <span>
                  <b>{titulo}</b>
                  {detalle}
                </span>
                <Icono nombre="derecha" tamano={20} />
              </Link>
            </li>
          ))}
        </ul>
        {redes?.length > 0 && (
          <p>
            También estamos en{' '}
            {redes.map((r, i) => (
              <span key={r._id}>
                {i > 0 && (i === redes.length - 1 ? ' y ' : ', ')}
                <a href={r.enlace} className="enlace" target="_blank" rel="noopener noreferrer">
                  {r.plataforma}
                </a>
              </span>
            ))}
            .
          </p>
        )}
      </div>
    </section>
  );
}

export default ContactoPage;
