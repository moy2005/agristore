/* eslint-disable react/prop-types */
import { formatoPrecio, ENVIO_GRATIS_DESDE } from '../../lib/formato';

// Caja de totales del carrito y del pedido
export default function ResumenPedido({ subtotal, envio, total, children, nota = true }) {
    const faltante = ENVIO_GRATIS_DESDE - subtotal;
    return (
        <aside className="tienda-resumen" aria-label="Resumen del pedido">
            <h2>Resumen</h2>
            <dl>
                <div><dt>Subtotal</dt><dd>{formatoPrecio(subtotal)}</dd></div>
                <div><dt>Envío</dt><dd>{envio ? formatoPrecio(envio) : 'Gratis'}</dd></div>
                <div className="tienda-resumen__total"><dt>Total</dt><dd>{formatoPrecio(total)}</dd></div>
            </dl>
            {nota && faltante > 0 && subtotal > 0 && (
                <p className="tienda-nota">Agrega {formatoPrecio(faltante)} más para obtener envío gratis.</p>
            )}
            {children}
        </aside>
    );
}
