import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Buscador from '../../components/ui/Buscador.jsx';
import { sinMovimiento } from '../../lib/movimiento';
import { entradaVista, montarPortada, VERTICAL } from './escenaPortada';
import '../../estilos/portada.css';

const TITULO = ['Todo lo que tu', 'cultivo necesita', 'para crecer.'];

const Foto = ({ className, nombre, medidas, ...props }) => (
  <picture className={className}>
    <source media={VERTICAL} type="image/avif" srcSet={`/img/portada/${nombre}-movil.avif`} />
    <source media={VERTICAL} srcSet={`/img/portada/${nombre}-movil.webp`} />
    <source type="image/avif" srcSet={`/img/portada/${nombre}.avif`} />
    <img src={`/img/portada/${nombre}.webp`} alt="" {...medidas} {...props} />
  </picture>
);

function Portada({ categorias }) {
  const raiz = useRef(null);
  const { key } = useLocation();
  // Una vez por visita, y solo si el inicio es la primera página que se abre
  const [conEntrada] = useState(() => key === 'default' && !entradaVista() && !sinMovimiento());

  useLayoutEffect(() => montarPortada(raiz.current, { conEntrada }), [conEntrada]);

  return (
    <section className={conEntrada ? 'portada portada--entrando sobre-oscuro' : 'portada sobre-oscuro'} ref={raiz}>
      <div className="portada__escena" aria-hidden="true">
        <div className="portada__fija">
          <Foto className="portada__fondo" nombre="fondo" medidas={{ width: 1920, height: 1200 }} fetchPriority="high" />
          <div className="portada__velo" />
          <Foto className="portada__planta" nombre="planta" medidas={{ width: 1330, height: 1330 }} fetchPriority="high" />
        </div>
      </div>

      {conEntrada && (
        <>
          <svg className="portada__brote" aria-hidden="true">
            <path />
            <path />
            <path />
          </svg>
          <span className="portada__nombre" aria-hidden="true">
            AgriStore
          </span>
        </>
      )}

      <div className="portada__texto">
        <h1 className="portada__titulo">
          {TITULO.map((linea) => (
            <span key={linea}>
              <i>{linea} </i>
            </span>
          ))}
        </h1>
        <p>Semillas, riego, nutrición y el equipo para controlar tu invernadero desde el celular.</p>
        <div className="portada__acciones">
          <Buscador variante="portada" />
          <Link to="/catalog" className="boton">
            Ver catálogo
          </Link>
        </div>
      </div>

      <nav className="portada__categorias" aria-label="Categorías">
        {categorias.map((c) => (
          <Link key={c._id} to={`/catalog?category=${c._id}`}>
            {c.name}
          </Link>
        ))}
      </nav>
    </section>
  );
}

export default Portada;
