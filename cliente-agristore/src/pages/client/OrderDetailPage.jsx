import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from '../../lib/avisos';
import { cancelOrderRequest, getOrderRequest, updateOrderStatusRequest } from '../../api/orders';
import { useAuth } from '../../context/AuthContext';
import { ESTADOS_PEDIDO, formatoFecha, formatoPrecio, mensajeDeError } from '../../lib/formato';
import EstadoPedido from '../../components/tienda/EstadoPedido';
import ResumenPedido from '../../components/tienda/ResumenPedido';
import '../../styles/tienda.css';

// Siguiente paso de cada estado en el panel de administración
const SIGUIENTE = { pagado: 'enviado', enviado: 'entregado' };

function OrderDetailPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const esAdmin = user?.role === 'admin';
    const [pedido, setPedido] = useState(null);
    const [error, setError] = useState(null);
    const [ocupado, setOcupado] = useState(false);

    useEffect(() => {
        getOrderRequest(id)
            .then((res) => setPedido(res.data))
            .catch((err) => setError(mensajeDeError(err, 'No se pudo cargar el pedido')));
    }, [id]);

    const ejecutar = async (accion, exito) => {
        setOcupado(true);
        try {
            const { data } = await accion();
            setPedido((p) => ({ ...data, user: p.user }));
            toast.success(exito);
        } catch (err) {
            toast.error(mensajeDeError(err));
        } finally {
            setOcupado(false);
        }
    };

    const cancelar = () => {
        if (!window.confirm('¿Cancelar este pedido? Esta acción no se puede deshacer.')) return;
        ejecutar(() => (esAdmin ? updateOrderStatusRequest(id, 'cancelado') : cancelOrderRequest(id)), 'Pedido cancelado');
    };

    if (error) {
        return (
            <section className="tienda-pagina">
                <p className="tienda-error" role="alert">{error}</p>
                <Link to={esAdmin ? '/admin/pedidos' : '/cuenta/pedidos'} className="tienda-enlace">Volver a pedidos</Link>
            </section>
        );
    }
    if (!pedido) return <section className="tienda-pagina"><p className="tienda-cargando">Cargando pedido…</p></section>;

    const d = pedido.direccion;
    const siguiente = SIGUIENTE[pedido.estado];

    return (
        <section className="tienda-pagina">
            <Link to={esAdmin ? '/admin/pedidos' : '/cuenta/pedidos'} className="tienda-enlace">← {esAdmin ? 'Pedidos' : 'Mis pedidos'}</Link>
            <header className="tienda-cabecera">
                <div>
                    <h1 className="tienda-titulo">Pedido {pedido.numero}</h1>
                    <p>{formatoFecha(pedido.createdAt, true)}</p>
                </div>
                <EstadoPedido estado={pedido.estado} />
            </header>
            <p className="tienda-nota">{ESTADOS_PEDIDO[pedido.estado]?.descripcion}</p>

            <div className="tienda-dos-columnas">
                <div>
                    <section className="tienda-tarjeta">
                        <h2>Productos</h2>
                        <ul className="tienda-lista tienda-lista--compacta">
                            {pedido.items.map((i) => (
                                <li key={i.product} className="tienda-item">
                                    <div className="tienda-item__imagen">{i.image && <img src={i.image} alt="" loading="lazy" />}</div>
                                    <div className="tienda-item__info">
                                        <Link to={`/products/${i.product}`} className="tienda-item__nombre">{i.name}</Link>
                                        <span className="tienda-item__precio">{i.quantity} × {formatoPrecio(i.unitPrice)}</span>
                                    </div>
                                    <span className="tienda-item__subtotal">{formatoPrecio(i.subtotal)}</span>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <section className="tienda-tarjeta">
                        <h2>Envío</h2>
                        <address className="tienda-direccion">
                            {d.nombre} · {d.telefono}<br />
                            {d.calle}{d.colonia ? `, ${d.colonia}` : ''}<br />
                            {d.cp} {d.ciudad}, {d.estado}
                            {d.referencias && <><br />Referencias: {d.referencias}</>}
                        </address>
                        {esAdmin && typeof pedido.user === 'object' && (
                            <p className="tienda-nota">Cliente: {pedido.user.realName} {pedido.user.lastName} · {pedido.user.email}</p>
                        )}
                    </section>

                    {pedido.historial?.length > 0 && (
                        <section className="tienda-tarjeta">
                            <h2>Seguimiento</h2>
                            <ol className="tienda-historial">
                                {pedido.historial.map((h, n) => (
                                    <li key={n}>
                                        <EstadoPedido estado={h.estado} />
                                        <span>{formatoFecha(h.fecha, true)}</span>
                                        {h.nota && <span>{h.nota}</span>}
                                    </li>
                                ))}
                            </ol>
                        </section>
                    )}
                </div>

                <ResumenPedido subtotal={pedido.subtotal} envio={pedido.envio} total={pedido.total} nota={false}>
                    <p className="tienda-nota">Pago simulado · ref. {pedido.pago?.referencia}</p>
                    {esAdmin && siguiente && (
                        <button type="button" className="tienda-boton tienda-boton--ancho" disabled={ocupado}
                            onClick={() => ejecutar(() => updateOrderStatusRequest(id, siguiente), `Pedido marcado como ${ESTADOS_PEDIDO[siguiente].etiqueta.toLowerCase()}`)}>
                            Marcar como {ESTADOS_PEDIDO[siguiente].etiqueta.toLowerCase()}
                        </button>
                    )}
                    {pedido.estado === 'pagado' && (
                        <button type="button" className="tienda-boton tienda-boton--secundario tienda-boton--ancho" onClick={cancelar} disabled={ocupado}>
                            Cancelar pedido
                        </button>
                    )}
                </ResumenPedido>
            </div>
        </section>
    );
}

export default OrderDetailPage;
