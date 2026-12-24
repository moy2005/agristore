import { Link } from 'react-router-dom';
import BotonAgregar from '../../components/producto/BotonAgregar.jsx';
import { useProductos } from '../../consultas/productos';
import { rutaDeProducto } from '../../lib/direcciones';
import { formatoPrecio, mensajeDeError } from '../../lib/formato';
import { rebaja, terminaOferta } from '../../lib/precios';
import Foto from '../../components/ui/Foto.jsx';
import '../../estilos/ofertas.css';

function OfertasPage() {
  const { data, error, refetch } = useProductos({ onSale: true, page: 1, limit: 100 });
  // Primero las que terminan antes
  const ofertas = data && [...data.productos].sort((a, b) => a.offer.endsAt.localeCompare(b.offer.endsAt));
  const vacia = ofertas?.length === 0;

  return (
    <section className="ofertas">
      <h1 className="titulo">{vacia ? 'Hoy no hay ofertas' : 'Ofertas'}</h1>
      <p>
        {error && !data
          ? mensajeDeError(error, 'No pudimos cargarlas. Revisa tu conexión e inténtalo de nuevo.')
          : vacia
            ? 'Cuando haya productos rebajados aparecerán aquí.'
            : 'Cada precio vale hasta la fecha que indica el producto o hasta agotar existencias.'}
      </p>
      {error && !data && (
        <button type="button" className="boton" onClick={() => refetch()}>
          Reintentar
        </button>
      )}
      {vacia && (
        <Link to="/catalog" className="boton">
          Ver catálogo
        </Link>
      )}
      {!error && !vacia && (
        <ul aria-busy={!ofertas}>
          {!ofertas && [1, 2, 3, 4].map((n) => <li key={n} className="oferta oferta--hueco" />)}
          {ofertas?.map((p) => (
            <li key={p._id} className="oferta">
              <Foto src={p.images?.[0]} ancho={900} sizes="(max-width: 900px) 118px, 252px" loading="lazy" />
              <div>
                <h2>
                  <Link to={rutaDeProducto(p)}>{p.name}</Link>
                </h2>
                <p className="oferta__precio">
                  <span className="precio">{formatoPrecio(p.offer.price)}</span>
                  <span className="solo-lectores"> antes </span>
                  <s>{formatoPrecio(p.price)}</s>
                  <b>−{rebaja(p)} %</b>
                </p>
                <p className="oferta__termina">{terminaOferta(p.offer)}</p>
                <BotonAgregar producto={p} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default OfertasPage;
