import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getOrdersRequest } from '../../api/orders';
import { ESTADOS_PEDIDO, formatoFecha, formatoPrecio, mensajeDeError, totalDe } from '../../lib/formato';
import EstadoPedido from '../../components/tienda/EstadoPedido';
import Paginacion from '../../components/tienda/Paginacion';
import '../../styles/tienda.css';

const POR_PAGINA = 20;

function ManageOrdersPage() {
    const [params, setParams] = useSearchParams();
    const estado = params.get('estado') || '';
    const q = params.get('q') || '';
    const pagina = Number(params.get('page')) || 1;
    const [busqueda, setBusqueda] = useState(q);
    const [datos, setDatos] = useState({ cargando: true, pedidos: [], total: 0, error: null });

    useEffect(() => {
        let activo = true;
        setDatos((d) => ({ ...d, cargando: true }));
        getOrdersRequest({ page: pagina, limit: POR_PAGINA, ...(estado && { estado }), ...(q && { q }) })
            .then((res) => activo && setDatos({ cargando: false, pedidos: res.data, total: totalDe(res), error: null }))
            .catch((err) => activo && setDatos({ cargando: false, pedidos: [], total: 0, error: mensajeDeError(err) }));
        return () => { activo = false; };
    }, [estado, q, pagina]);

    const actualizar = (cambios) => {
        const siguiente = new URLSearchParams(params);
        for (const [k, v] of Object.entries(cambios)) {
            if (v) siguiente.set(k, v);
            else siguiente.delete(k);
        }
        if (!('page' in cambios)) siguiente.delete('page');
        setParams(siguiente);
    };

    const { cargando, pedidos, total, error } = datos;

    return (
        <section className="tienda-pagina tienda-pagina--ancha">
            <header className="tienda-cabecera">
                <h1 className="tienda-titulo">Pedidos</h1>
                <Link to="/admin/reportes" className="tienda-enlace">Ver reportes</Link>
            </header>

            <div className="tienda-filtros">
                <form onSubmit={(e) => { e.preventDefault(); actualizar({ q: busqueda.trim() }); }} role="search">
                    <label className="tienda-campo">
                        <span>Número de pedido</span>
                        <input value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="AG-…" maxLength={40} />
                    </label>
                </form>
                <div className="tienda-chips" role="group" aria-label="Filtrar por estado">
                    <button type="button" aria-pressed={!estado} onClick={() => actualizar({ estado: '' })}>Todos</button>
                    {Object.entries(ESTADOS_PEDIDO).map(([clave, { etiqueta }]) => (
                        <button key={clave} type="button" aria-pressed={estado === clave} onClick={() => actualizar({ estado: clave })}>
                            {etiqueta}
                        </button>
                    ))}
                </div>
            </div>

            {error && <p className="tienda-error" role="alert">{error}</p>}
            {cargando ? (
                <p className="tienda-cargando">Cargando…</p>
            ) : pedidos.length === 0 ? (
                <p className="tienda-nota">No hay pedidos con esos filtros.</p>
            ) : (
                <div className="tienda-tabla-contenedor">
                    <table className="tienda-tabla">
                        <thead>
                            <tr><th>Pedido</th><th>Fecha</th><th>Cliente</th><th>Artículos</th><th>Total</th><th>Estado</th></tr>
                        </thead>
                        <tbody>
                            {pedidos.map((p) => (
                                <tr key={p._id}>
                                    <td><Link to={`/admin/pedidos/${p._id}`}>{p.numero}</Link></td>
                                    <td>{formatoFecha(p.createdAt)}</td>
                                    <td>{p.user ? `${p.user.realName} ${p.user.lastName}` : '—'}</td>
                                    <td>{p.items.reduce((s, i) => s + i.quantity, 0)}</td>
                                    <td>{formatoPrecio(p.total)}</td>
                                    <td><EstadoPedido estado={p.estado} /></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Paginacion pagina={pagina} total={total} porPagina={POR_PAGINA} onCambiar={(n) => actualizar({ page: String(n) })} />
        </section>
    );
}

export default ManageOrdersPage;
