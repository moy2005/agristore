/* eslint-disable react/prop-types */
import { ESTADOS_PEDIDO } from '../../lib/formato';

export default function EstadoPedido({ estado }) {
    return <span className={`tienda-estado tienda-estado--${estado}`}>{ESTADOS_PEDIDO[estado]?.etiqueta || estado}</span>;
}
