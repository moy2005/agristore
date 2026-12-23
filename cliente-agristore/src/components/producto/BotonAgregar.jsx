import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { toast } from '../../lib/avisos';

// Agrega una unidad desde un listado. Las cuentas de administración no compran.
function BotonAgregar({ producto }) {
  const { user } = useAuth();
  const { agregar, items } = useCart();
  const navigate = useNavigate();
  const { _id, name, stock } = producto;
  if (user?.role === 'admin') return null;

  const alCarrito = () => {
    const antes = items.find((i) => i._id === _id)?.quantity ?? 0;
    if (agregar(producto, 1) > antes) {
      toast.success(`${name} se agregó al carrito`, { accion: { texto: 'Ver carrito', alPulsar: () => navigate('/cart') }, grupo: 'carrito' });
    } else toast.info(`Ya tienes en el carrito todo lo que queda de ${name}`, { grupo: 'carrito' });
  };

  return (
    <button
      type="button"
      className="boton-contorno"
      disabled={stock === 0}
      onClick={alCarrito}
      aria-label={stock === 0 ? `${name}, agotado` : `Agregar ${name} al carrito`}
    >
      {stock === 0 ? 'Agotado' : 'Agregar'}
    </button>
  );
}

export default BotonAgregar;
