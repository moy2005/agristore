import { Link } from 'react-router-dom';
import { useResponsable } from '../../consultas/contenido';

// Quién responde por la tienda. Se escribe en el panel: Contenido > Datos legales
function Responsable() {
  const datos = useResponsable();
  if (!datos) {
    return (
      <p>
        Para cualquier asunto legal o sobre tus datos, escríbenos desde <Link to="/contact">Contacto</Link>.
      </p>
    );
  }
  return (
    <dl>
      <div>
        <dt>Responsable</dt>
        <dd>{datos.nombre}</dd>
      </div>
      <div>
        <dt>Domicilio</dt>
        <dd>{datos.domicilio}</dd>
      </div>
      <div>
        <dt>Correo</dt>
        <dd>
          <a href={`mailto:${datos.correo}`}>{datos.correo}</a>
        </dd>
      </div>
      <div>
        <dt>Teléfono</dt>
        <dd>
          <a href={`tel:${datos.telefono.replace(/[^\d+]/g, '')}`}>{datos.telefono}</a>
        </dd>
      </div>
    </dl>
  );
}

export default Responsable;
