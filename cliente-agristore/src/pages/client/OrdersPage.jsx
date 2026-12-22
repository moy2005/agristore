import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaBoxOpen } from 'react-icons/fa';
import { getMyOrdersRequest } from '../../api/orders';
import { formatoFecha, formatoPrecio, mensajeDeError, totalDe } from '../../lib/formato';
import EstadoPedido from '../../components/tienda/EstadoPedido';
import Paginacion from '../../components/tienda/Paginacion';
import '../../styles/tienda.css';

const POR_PAGINA = 10;

function OrdersPage() {
    const [pagina, setPagina] = useState(1);
    const [estado, setEstado] = useState({ cargando: true, pedidos: [], total: 0, error: null });

    useEffect(() => {
        let activo = true;
        setEstado((e) => ({ ...e, cargando: true }));
        getMyOrdersRequest({ page: pagina, limit: POR_PAGINA })
            .then((res) => activo && setEstado({ cargando: false, pedidos: res.data, total: totalDe(res), error: null }))
            .catch((error) => activo && setEstado({ cargando: false, pedidos: [], total: 0, error: mensajeDeError(error) }));
        return () => { activo = false; };
    }, [pagina]);

    const { cargando, pedidos, total, error } = estado;

    return (
        <section className="tienda-pagina">
            <h1 className="tienda-titulo">Mis pedidos</h1>
            {error && <p className="tienda-error" role="alert">{error}</p>}
            {cargando ? (
                <p className="tienda-cargando">Cargando pedidos…</p>
            ) : pedidos.length === 0 && !error ? (
                <div className="tienda-vacio">
                    <FaBoxOpen aria-hidden="true" />
                    <h2>Aún no tienes pedidos</h2>
                    <Link to="/catalog" className="tienda-boton">Ir al catálogo</Link>
                </div>
            ) : (
                <>
                    <ul className="tienda-pedidos">
                        {pedidos.map((p) => (
                            <li key={p._id}>
                                <Link to={`/cuenta/pedidos/${p._id}`} className="tienda-pedido">
                                    <div>
                                        <strong>{p.numero}</strong>
                                        <span>{formatoFecha(p.createdAt)}</span>
                                    </div>
                                    <span>{p.items.reduce((s, i) => s + i.quantity, 0)} artículos</span>
                                    <EstadoPedido estado={p.estado} />
                                    <strong>{formatoPrecio(p.total)}</strong>
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <Paginacion pagina={pagina} total={total} porPagina={POR_PAGINA} onCambiar={setPagina} />
                </>
            )}
        </section>
    );
}

export default OrdersPage;
