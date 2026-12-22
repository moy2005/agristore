import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSummaryRequest } from '../../api/orders';
import { ESTADOS_PEDIDO, formatoPrecio, mensajeDeError } from '../../lib/formato';
import '../../styles/tienda.css';

const nombreMes = (clave) => {
    const [anio, mes] = clave.split('-').map(Number);
    return new Date(Date.UTC(anio, mes - 1, 15)).toLocaleDateString('es-MX', { month: 'short', year: '2-digit', timeZone: 'UTC' });
};

function ReportsPage() {
    const [resumen, setResumen] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        getSummaryRequest({ meses: 12, umbralStock: 5 })
            .then((res) => setResumen(res.data))
            .catch((err) => setError(mensajeDeError(err, 'No se pudo cargar el reporte')));
    }, []);

    if (error) return <section className="tienda-pagina"><p className="tienda-error" role="alert">{error}</p></section>;
    if (!resumen) return <section className="tienda-pagina"><p className="tienda-cargando">Cargando reporte…</p></section>;

    const { totales, porMes, masVendidos, porEstado, stockBajo } = resumen;
    const maximo = Math.max(1, ...porMes.map((m) => m.ingresos));

    return (
        <section className="tienda-pagina tienda-pagina--ancha">
            <header className="tienda-cabecera">
                <h1 className="tienda-titulo">Reportes</h1>
                <Link to="/admin/pedidos" className="tienda-enlace">Ver pedidos</Link>
            </header>

            <section className="tienda-kpis" aria-label="Totales (sin pedidos cancelados)">
                <div><span>Ingresos</span><strong>{formatoPrecio(totales.ingresos)}</strong></div>
                <div><span>Pedidos</span><strong>{totales.pedidos}</strong></div>
                <div><span>Ticket promedio</span><strong>{formatoPrecio(totales.ticketPromedio)}</strong></div>
                <div><span>Unidades vendidas</span><strong>{totales.unidades}</strong></div>
            </section>

            <div className="tienda-reportes">
                <section className="tienda-tarjeta tienda-reportes__ancho">
                    <h2>Ingresos por mes</h2>
                    {porMes.length === 0 ? (
                        <p className="tienda-nota">Todavía no hay ventas en los últimos 12 meses.</p>
                    ) : (
                        <ol className="tienda-barras" aria-label="Ingresos por mes">
                            {porMes.map((m) => (
                                <li key={m.mes}>
                                    <span className="tienda-barras__valor">{formatoPrecio(m.ingresos)}</span>
                                    <span className="tienda-barras__barra" style={{ height: `${Math.max(4, (m.ingresos / maximo) * 100)}%` }} />
                                    <span className="tienda-barras__mes">{nombreMes(m.mes)}</span>
                                    <span className="tienda-barras__pedidos">{m.pedidos} {m.pedidos === 1 ? 'pedido' : 'pedidos'}</span>
                                </li>
                            ))}
                        </ol>
                    )}
                </section>

                <section className="tienda-tarjeta">
                    <h2>Más vendidos</h2>
                    {masVendidos.length === 0 ? <p className="tienda-nota">Sin ventas todavía.</p> : (
                        <table className="tienda-tabla">
                            <thead><tr><th>Producto</th><th>Unidades</th><th>Ingresos</th></tr></thead>
                            <tbody>
                                {masVendidos.map((p) => (
                                    <tr key={p.product}><td><Link to={`/products/${p.product}`}>{p.name}</Link></td><td>{p.unidades}</td><td>{formatoPrecio(p.ingresos)}</td></tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>

                <section className="tienda-tarjeta">
                    <h2>Stock bajo (5 o menos)</h2>
                    {stockBajo.length === 0 ? <p className="tienda-nota">Todo el catálogo tiene existencias suficientes.</p> : (
                        <table className="tienda-tabla">
                            <thead><tr><th>Producto</th><th>Stock</th><th></th></tr></thead>
                            <tbody>
                                {stockBajo.map((p) => (
                                    <tr key={p._id}>
                                        <td>{p.name}</td>
                                        <td className={p.stock === 0 ? 'tienda-agotado' : undefined}>{p.stock === 0 ? 'Agotado' : p.stock}</td>
                                        <td><Link to={`/admin/productos/${p._id}/editar`}>Editar</Link></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </section>

                <section className="tienda-tarjeta">
                    <h2>Pedidos por estado</h2>
                    <ul className="tienda-estados">
                        {Object.entries(ESTADOS_PEDIDO).map(([clave, { etiqueta }]) => (
                            <li key={clave}>
                                <Link to={`/admin/pedidos?estado=${clave}`}>{etiqueta}</Link>
                                <strong>{porEstado[clave] || 0}</strong>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </section>
    );
}

export default ReportsPage;
