import { Link } from 'react-router-dom';
import { formatoPrecio } from '../../lib/formato';
import { precioVigente, rebaja } from '../../lib/precios';
import BotonAgregar from './BotonAgregar.jsx';
import '../../estilos/producto.css';

const POCAS = 5;

function TarjetaProducto({ producto, nivel: Titulo = 'h3' }) {
  const { _id, name, price, offer, stock, images } = producto;
  return (
    <article className="tarjeta">
      <div className="tarjeta__foto">{images?.[0] && <img src={images[0]} alt="" loading="lazy" width="900" height="900" />}</div>
      <Titulo>
        <Link to={`/products/${_id}`}>{name}</Link>
      </Titulo>
      {stock > 0 && stock <= POCAS && <p className="tarjeta__pocas">{stock === 1 ? 'Queda 1' : `Quedan ${stock}`}</p>}
      {offer && (
        <p className="tarjeta__oferta">
          <span className="solo-lectores">Antes </span>
          <s>{formatoPrecio(price)}</s> <b>−{rebaja(producto)} %</b>
        </p>
      )}
      <div className="tarjeta__compra">
        <span className="precio">{formatoPrecio(precioVigente(producto))}</span>
        <BotonAgregar producto={producto} />
      </div>
    </article>
  );
}

export default TarjetaProducto;
