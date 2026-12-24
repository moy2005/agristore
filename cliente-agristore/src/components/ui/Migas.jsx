import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import '../../estilos/migas.css';

// Ruta de la página: [['Catálogo', '/catalog'], ['Semillas']]. Lo que no lleva dirección es texto.
function Migas({ pasos }) {
  return (
    <nav className="migas" aria-label="Ruta">
      {pasos.map(([texto, a], i) => (
        <Fragment key={texto}>
          {i > 0 && <span aria-hidden="true">/</span>}
          {a ? <Link to={a}>{texto}</Link> : <span aria-current="page">{texto}</span>}
        </Fragment>
      ))}
    </nav>
  );
}

export default Migas;
