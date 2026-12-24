import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Encabezado from '../../components/admin/Encabezado.jsx';
import { Pestanas } from '../../components/admin/Filtros.jsx';
import PieDeLista from '../../components/admin/PieDeLista.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import Confirmar from '../../components/ui/Confirmar.jsx';
import Migas from '../../components/ui/Migas.jsx';
import { useEliminarMensaje, useMarcarMensaje, useMensajes, usePendientes } from '../../consultas/admin';
import { useFiltros } from '../../hooks/useFiltros';
import { toast } from '../../lib/avisos';
import { mensajeDeError } from '../../lib/formato';
import { formatoDiaHora } from '../../lib/tiempo';
import '../../estilos/mensajes.css';

const NO_SE_PUDO = 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.';

function Lectura({ mensaje, volver }) {
  const { _id, nombre, email, telefono, asunto, mensaje: texto, leido, createdAt } = mensaje;
  const navigate = useNavigate();
  const [preguntando, setPreguntando] = useState(false);
  const { mutate: marcar } = useMarcarMensaje();
  const { mutateAsync: eliminar } = useEliminarMensaje();

  // Abrirlo es leerlo
  useEffect(() => {
    if (!leido) marcar({ id: _id, leido: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- solo al abrir: después se puede volver a marcar como no leído

  const cerrar = () => navigate(volver, { replace: true, preventScrollReset: true });

  return (
    <article>
      <div className="mensajes__volver">
        <Migas pasos={[['Mensajes', `/admin/mensajes?${volver.search}`], [nombre]]} />
      </div>
      <h2>{asunto}</h2>
      <p className="mensajes__de">
        {nombre}, <a href={`mailto:${email}`}>{email}</a>
        {telefono && (
          <>
            , <a href={`tel:${telefono}`}>{telefono}</a>
          </>
        )}
        <br />
        {formatoDiaHora(createdAt)}
      </p>
      <p className="mensajes__texto">{texto}</p>
      <div className="mensajes__acciones">
        <a className="boton" href={`mailto:${email}?subject=${encodeURIComponent(`Re: ${asunto}`)}`}>
          Responder por correo
        </a>
        <button
          type="button"
          className="boton-contorno boton-contorno--grande"
          onClick={() => marcar({ id: _id, leido: false }, { onSuccess: cerrar, onError: (error) => toast.error(mensajeDeError(error, NO_SE_PUDO)) })}
        >
          Marcar como no leído
        </button>
        <button type="button" className="enlace enlace--peligro" onClick={() => setPreguntando(true)}>
          Eliminar
        </button>
      </div>
      {preguntando && (
        <Confirmar
          titulo="¿Eliminar este mensaje?"
          texto={`Es de ${nombre}. No se puede recuperar.`}
          si="Eliminar"
          haciendo="Eliminando…"
          peligro
          alCerrar={() => setPreguntando(false)}
          alConfirmar={async () => {
            await eliminar(_id);
            toast.success('El mensaje se eliminó');
            cerrar();
          }}
        />
      )}
    </article>
  );
}

function MensajesPage() {
  const { leer, pagina, con, hay } = useFiltros();
  const leidos = leer('leidos', ['si', 'no']);
  const abierto = leer('abrir');
  const { data, error, refetch } = useMensajes({ pagina, leido: leidos && String(leidos === 'si') });
  const { data: pendientes } = usePendientes();
  const mensaje = data?.lista.find((m) => m._id === abierto);
  const enPagina = { page: pagina > 1 ? pagina : '' };

  return (
    <div className="mensajes" data-abierto={Boolean(mensaje) || undefined}>
      <div className="mensajes__arriba">
        <Encabezado titulo="Mensajes" nota="Se borran solos después de un año" />
        <div className="filtros">
          <Pestanas
            param="leidos"
            etiqueta="Filtrar mensajes"
            opciones={[
              ['', 'Todos'],
              ['no', 'Sin leer', pendientes?.mensajes],
              ['si', 'Leídos'],
            ]}
          />
        </div>
      </div>
      <Consultado
        consulta={{ data: data?.lista, error, refetch }}
        vacio={hay && leidos ? (leidos === 'no' ? 'No tienes mensajes sin leer.' : 'Todavía no has leído ninguno.') : 'Todavía no hay mensajes. Aquí llega lo que escriban en Contacto.'}
      >
        {(lista) => (
          <div className="mensajes__caja">
            <ul>
              {lista.map((m) => (
                <li key={m._id} data-nuevo={!m.leido || undefined}>
                  <Link to={con({ ...enPagina, abrir: m._id })} preventScrollReset={window.innerWidth > 860} aria-current={m._id === abierto ? 'true' : undefined}>
                    <span>
                      {!m.leido && <span className="solo-lectores">Sin leer: </span>}
                      <span>{m.nombre}</span>
                      <time dateTime={m.createdAt}>{formatoDiaHora(m.createdAt)}</time>
                    </span>
                    <b>{m.asunto}</b>
                    <small>{m.mensaje}</small>
                  </Link>
                </li>
              ))}
            </ul>
            {mensaje ? <Lectura key={mensaje._id} mensaje={mensaje} volver={con({ ...enPagina, abrir: '' })} /> : <p className="mensajes__elige">Elige un mensaje para leerlo.</p>}
          </div>
        )}
      </Consultado>
      {data && <PieDeLista total={data.total} />}
    </div>
  );
}

export default MensajesPage;
