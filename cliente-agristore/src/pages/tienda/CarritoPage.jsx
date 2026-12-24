import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Cantidad from '../../components/tienda/Cantidad.jsx';
import Resumen from '../../components/tienda/Resumen.jsx';
import { useProductosPorIds } from '../../consultas/productos';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { cerrarGrupo, toast } from '../../lib/avisos';
import { rutaDeProducto } from '../../lib/direcciones';
import { ENVIO_GRATIS_DESDE, formatoPrecio } from '../../lib/formato';
import Foto from '../../components/ui/Foto.jsx';
import '../../estilos/carrito.css';

const POCAS = 5;

function ResumenDelCarrito() {
  const { subtotal, envio, total } = useCart();
  const { user } = useAuth();
  const falta = ENVIO_GRATIS_DESDE - subtotal;
  return (
    <Resumen
      subtotal={subtotal}
      envio={envio}
      total={total}
      antes={
        <div className="resumen__envio">
          <p>
            {falta > 0 ? (
              <>
                Te faltan <b>{formatoPrecio(falta)}</b> para el envío gratis
              </>
            ) : (
              <b>Tu envío es gratis</b>
            )}
          </p>
          <div aria-hidden="true">
            <i style={{ transform: `scaleX(${Math.min(1, subtotal / ENVIO_GRATIS_DESDE)})` }} />
          </div>
        </div>
      }
    >
      {user?.role === 'admin' ? (
        <p>Las cuentas de administración no pueden comprar.</p>
      ) : (
        <Link to="/checkout" className="boton">
          Continuar al pago
        </Link>
      )}
      <Link to="/catalog" className="enlace">
        Seguir comprando
      </Link>
    </Resumen>
  );
}

function CarritoPage() {
  const { items, cambiarCantidad, quitar, reponer, ponerAlDia } = useCart();
  const [cambios, setCambios] = useState([]);

  // «Se agregó al carrito» ya no hace falta aquí y taparía la lista
  useEffect(() => cerrarGrupo('carrito'), []);

  // El carrito se guarda en este equipo: al abrirlo se revisa con la tienda que nada haya cambiado
  const [ids] = useState(() => items.map((i) => i._id));
  const { data: productos } = useProductosPorIds(ids);
  useEffect(() => {
    if (!productos) return;
    const nuevos = ponerAlDia(productos, ids);
    if (nuevos.length) setCambios(nuevos);
  }, [productos, ids, ponerAlDia]);

  const alQuitar = (item, lugar) => {
    quitar(item._id);
    toast.info(`Quitaste ${item.name}`, { accion: { texto: 'Deshacer', alPulsar: () => reponer(item, lugar) }, grupo: 'carrito' });
  };

  const avisoDeCambios = cambios.length > 0 && (
    <div className="carrito__cambios" role="status">
      <b>Tu carrito cambió desde la última vez</b>
      <ul>
        {cambios.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </div>
  );

  if (items.length === 0) {
    return (
      <section className="carrito carrito--vacio">
        <Foto src="/img/productos/charola-de-germinacion-200-cavidades.webp" ancho={900} sizes="(max-width: 760px) 92vw, 520px" />
        <div>
          {avisoDeCambios}
          <h1 className="titulo">Tu carrito está vacío</h1>
          <p>Lo que agregues desde el catálogo aparecerá aquí.</p>
          <Link to="/catalog" className="boton">
            Ver catálogo
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="carrito">
      <h1 className="titulo">Tu carrito</h1>
      {avisoDeCambios}
      <div className="carrito__columnas">
        <ul className="carrito__lista">
          {items.map((item, i) => (
            <li key={item._id}>
              {item.image ? <Foto src={item.image} ancho={112} /> : <span className="carrito__sin-foto" />}
              <div className="carrito__nombre">
                <h2>
                  <Link to={rutaDeProducto(item)}>{item.name}</Link>
                </h2>
                <p>{formatoPrecio(item.price)} cada uno</p>
                {item.stock <= POCAS && <p className="carrito__pocas">{item.stock === 1 ? 'Queda 1' : `Quedan ${item.stock}`}</p>}
                <button type="button" onClick={() => alQuitar(item, i)} aria-label={`Quitar ${item.name}`}>
                  Quitar
                </button>
              </div>
              <Cantidad
                valor={item.quantity}
                max={item.stock}
                etiqueta={`Cantidad de ${item.name}`}
                alCambiar={(n) => cambiarCantidad(item._id, n)}
              />
              <span className="precio">{formatoPrecio(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <ResumenDelCarrito />
      </div>
    </section>
  );
}

export default CarritoPage;
