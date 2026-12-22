import { Link, useNavigate } from 'react-router-dom';
import { FaTrashAlt, FaShoppingCart } from 'react-icons/fa';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatoPrecio } from '../../lib/formato';
import ResumenPedido from '../../components/tienda/ResumenPedido';
import SelectorCantidad from '../../components/tienda/SelectorCantidad';
import '../../styles/tienda.css';

function CartPage() {
    const { items, subtotal, envio, total, cambiarCantidad, quitar } = useCart();
    const { user } = useAuth();
    const navigate = useNavigate();

    if (items.length === 0) {
        return (
            <section className="tienda-pagina">
                <div className="tienda-vacio">
                    <FaShoppingCart aria-hidden="true" />
                    <h1>Tu carrito está vacío</h1>
                    <p>Explora el catálogo y agrega los productos que necesitas.</p>
                    <Link to="/catalog" className="tienda-boton">Ver productos</Link>
                </div>
            </section>
        );
    }

    const esAdmin = user?.role === 'admin';

    return (
        <section className="tienda-pagina">
            <h1 className="tienda-titulo">Carrito</h1>
            <div className="tienda-dos-columnas">
                <ul className="tienda-lista" aria-label="Productos en el carrito">
                    {items.map((item) => (
                        <li key={item._id} className="tienda-item">
                            <Link to={`/products/${item._id}`} className="tienda-item__imagen">
                                {item.image ? <img src={item.image} alt="" loading="lazy" /> : null}
                            </Link>
                            <div className="tienda-item__info">
                                <Link to={`/products/${item._id}`} className="tienda-item__nombre">{item.name}</Link>
                                <span className="tienda-item__precio">{formatoPrecio(item.price)} c/u</span>
                                {item.stock <= 5 && <span className="tienda-aviso">Quedan {item.stock}</span>}
                            </div>
                            <SelectorCantidad
                                valor={item.quantity}
                                max={item.stock}
                                etiqueta={`Cantidad de ${item.name}`}
                                onChange={(n) => cambiarCantidad(item._id, n)}
                            />
                            <span className="tienda-item__subtotal">{formatoPrecio(item.price * item.quantity)}</span>
                            <button type="button" className="tienda-icono" onClick={() => quitar(item._id)} aria-label={`Quitar ${item.name}`}>
                                <FaTrashAlt aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>

                <ResumenPedido subtotal={subtotal} envio={envio} total={total}>
                    {esAdmin ? (
                        <p className="tienda-nota">Las cuentas de administración no pueden hacer pedidos.</p>
                    ) : (
                        <button type="button" className="tienda-boton tienda-boton--ancho" onClick={() => navigate('/checkout')}>
                            Continuar al pago
                        </button>
                    )}
                    <Link to="/catalog" className="tienda-enlace">Seguir comprando</Link>
                </ResumenPedido>
            </div>
        </section>
    );
}

export default CartPage;
