import { useId } from 'react';
import { formatoPrecio } from '../../lib/formato';
import '../../estilos/resumen.css';

// Caja de totales del carrito, del pago y del pedido. `antes` va entre el título y las cuentas.
function Resumen({ titulo = 'Resumen', subtotal, envio, total, antes, children }) {
  const id = useId();
  return (
    <aside className="resumen" aria-labelledby={id}>
      <h2 id={id}>{titulo}</h2>
      {antes}
      <dl>
        <div>
          <dt>Subtotal</dt>
          <dd>{formatoPrecio(subtotal)}</dd>
        </div>
        <div>
          <dt>Envío</dt>
          <dd>{envio ? formatoPrecio(envio) : 'Gratis'}</dd>
        </div>
        <div className="resumen__total">
          <dt>Total</dt>
          <dd>{formatoPrecio(total)}</dd>
        </div>
      </dl>
      {children}
    </aside>
  );
}

export default Resumen;
