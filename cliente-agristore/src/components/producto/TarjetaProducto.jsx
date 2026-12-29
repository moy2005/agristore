import { Link } from 'react-router-dom';
import { formatoPrecio, juntarMedida } from '../../lib/formato';
import { rutaDeProducto } from '../../lib/direcciones';
import { precioVigente, rebaja } from '../../lib/precios';
import BotonAgregar from './BotonAgregar.jsx';
import Foto from '../ui/Foto.jsx';
import '../../estilos/producto.css';

const POCAS = 5;
const A_LA_VISTA = 4;

// lugar: su posición en la página, si el listado empieza a la vista. Las primeras fotos no esperan
function TarjetaProducto({ producto, lugar = A_LA_VISTA, nivel: Titulo = 'h3', sizes = '(max-width: 760px) 45vw, (max-width: 1500px) 260px, 21vw' }) {
  const { name, price, offer, stock, images } = producto;
  return (
    <article className="tarjeta">
      <div className="tarjeta__foto">{images?.[0] && <Foto src={images[0]} ancho={900} sizes={sizes} loading={lugar < A_LA_VISTA ? undefined : 'lazy'} fetchPriority={lugar === 0 ? 'high' : undefined} />}</div>
      <Titulo>
        <Link to={rutaDeProducto(producto)}>{juntarMedida(name)}</Link>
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
