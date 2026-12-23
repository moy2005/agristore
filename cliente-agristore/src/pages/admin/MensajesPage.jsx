import { useEffect, useState } from 'react';
import { toast } from '../../lib/avisos';
import { deleteMessageRequest, getMessagesRequest, markMessageRequest } from '../../api/contact';
import { formatoFecha, mensajeDeError, totalDe } from '../../lib/formato';
import Paginacion from '../../components/tienda/Paginacion';
import '../../styles/tienda.css';

const POR_PAGINA = 20;

function MensajesPage() {
    const [filtro, setFiltro] = useState('false');
    const [pagina, setPagina] = useState(1);
    const [datos, setDatos] = useState({ cargando: true, mensajes: [], total: 0 });
    const [recarga, setRecarga] = useState(0);

    useEffect(() => {
        let activo = true;
        getMessagesRequest({ page: pagina, limit: POR_PAGINA, ...(filtro && { leido: filtro }) })
            .then((res) => activo && setDatos({ cargando: false, mensajes: res.data, total: totalDe(res) }))
            .catch((err) => {
                toast.error(mensajeDeError(err));
                if (activo) setDatos({ cargando: false, mensajes: [], total: 0 });
            });
        return () => { activo = false; };
    }, [filtro, pagina, recarga]);

    const cambiarFiltro = (valor) => { setFiltro(valor); setPagina(1); };

    const marcar = async (m) => {
        try {
            await markMessageRequest(m._id, !m.leido);
            setRecarga((n) => n + 1);
        } catch (err) {
            toast.error(mensajeDeError(err));
        }
    };

    const borrar = async (m) => {
        if (!window.confirm(`¿Eliminar el mensaje de ${m.nombre}? No se puede deshacer.`)) return;
        try {
            await deleteMessageRequest(m._id);
            toast.success('Mensaje eliminado');
            setRecarga((n) => n + 1);
        } catch (err) {
            toast.error(mensajeDeError(err));
        }
    };

    return (
        <section className="tienda-pagina tienda-pagina--ancha">
            <h1 className="tienda-titulo">Mensajes de contacto</h1>
            <div className="tienda-chips" role="group" aria-label="Filtrar mensajes">
                <button type="button" aria-pressed={filtro === 'false'} onClick={() => cambiarFiltro('false')}>Sin leer</button>
                <button type="button" aria-pressed={filtro === 'true'} onClick={() => cambiarFiltro('true')}>Leídos</button>
                <button type="button" aria-pressed={filtro === ''} onClick={() => cambiarFiltro('')}>Todos</button>
            </div>

            {datos.cargando ? <p className="tienda-cargando">Cargando…</p> : datos.mensajes.length === 0 ? (
                <p className="tienda-nota">No hay mensajes.</p>
            ) : (
                <ul className="tienda-mensajes">
                    {datos.mensajes.map((m) => (
                        <li key={m._id} className={`tienda-tarjeta${m.leido ? '' : ' tienda-mensaje--nuevo'}`}>
                            <header>
                                <strong>{m.asunto}</strong>
                                <span>{formatoFecha(m.createdAt, true)}</span>
                            </header>
                            <p className="tienda-mensaje__texto">{m.mensaje}</p>
                            <p className="tienda-nota">
                                {m.nombre} · <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.asunto}`)}`}>{m.email}</a>
                                {m.telefono && <> · {m.telefono}</>}
                            </p>
                            <div className="tienda-acciones">
                                <button type="button" className="tienda-boton tienda-boton--secundario" onClick={() => marcar(m)}>
                                    {m.leido ? 'Marcar como no leído' : 'Marcar como leído'}
                                </button>
                                <button type="button" className="tienda-boton tienda-boton--peligro" onClick={() => borrar(m)}>Eliminar</button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            <Paginacion pagina={pagina} total={datos.total} porPagina={POR_PAGINA} onCambiar={setPagina} />
        </section>
    );
}

export default MensajesPage;
