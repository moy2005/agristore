import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatoPrecio } from '../../lib/formato';
import '../../estilos/producto.css';

const POCAS = 5;

function TarjetaProducto({ producto, nivel: Titulo = 'h3' }) {
  const { user } = useAuth();
  const { agregar, items } = useCart();
  const { _id, name, price, stock, images } = producto;

  const agregarAlCarrito = () => {
    const antes = items.find((i) => i._id === _id)?.quantity || 0;
    if (agregar(producto, 1) > antes) toast.success(`${name} se agregó al carrito`);
    else toast.info(`Ya tienes en el carrito todo lo que queda de ${name}`);
  };

  return (
    <article className="tarjeta">
      <div className="tarjeta__foto">{images?.[0] && <img src={images[0]} alt="" loading="lazy" width="900" height="900" />}</div>
      <Titulo>
        <Link to={`/products/${_id}`}>{name}</Link>
      </Titulo>
      {stock > 0 && stock <= POCAS && <p className="tarjeta__pocas">{stock === 1 ? 'Queda 1' : `Quedan ${stock}`}</p>}
      <div className="tarjeta__compra">
        <span className="precio">{formatoPrecio(price)}</span>
        {user?.role !== 'admin' && (
          <button
            type="button"
            className="boton-contorno"
            disabled={stock === 0}
            onClick={agregarAlCarrito}
            aria-label={stock === 0 ? `${name}, agotado` : `Agregar ${name} al carrito`}
          >
            {stock === 0 ? 'Agotado' : 'Agregar'}
          </button>
        )}
      </div>
    </article>
  );
}

export default TarjetaProducto;
