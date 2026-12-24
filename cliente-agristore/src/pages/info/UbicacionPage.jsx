import { useState } from 'react';
import { Link } from 'react-router-dom';
import DatosEstructurados from '../../components/cabeza/DatosEstructurados.jsx';
import MapaTienda from '../../components/info/MapaTienda.jsx';
import { useContenido } from '../../consultas/contenido';
import { deLugares } from '../../lib/datosEstructurados';
import FotoViva from '../../lib/escena/FotoViva.jsx';
import { mensajeDeError } from '../../lib/formato';
import '../../estilos/mapa.css';
import '../../estilos/ubicacion.css';

const encuadre = (W, H) => ({ an: Math.max(1.06, (2 * H) / W), y: 1.03, fza: 0.62 });

function Ficha({ lugar }) {
  return (
    <>
      <dl>
        <div>
          <dt>Dirección</dt>
          <dd>
            <address>
              {lugar.direccion}
              <br />
              {lugar.ciudad}
            </address>
          </dd>
        </div>
        {lugar.horario && (
          <div>
            <dt>Horario</dt>
            <dd>{lugar.horario}</dd>
          </div>
        )}
        {lugar.telefono && (
          <div>
            <dt>Teléfono</dt>
            <dd>
              <a href={`tel:${lugar.telefono.replace(/[^\d+]/g, '')}`}>{lugar.telefono}</a>
            </dd>
          </div>
        )}
      </dl>
      <a
        className="boton"
        href={`https://www.google.com/maps/dir/?api=1&destination=${lugar.latitud},${lugar.longitud}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Cómo llegar
        <span className="solo-lectores"> (abre Google Maps en otra pestaña)</span>
      </a>
    </>
  );
}

function UbicacionPage() {
  const { data: lugares, error, refetch } = useContenido('/ubicaciones');
  const [elegido, setElegido] = useState(0);
  const lugar = lugares?.[elegido];

  return (
    <section className="ubicacion" aria-busy={!lugares && !error}>
      {lugares?.length > 0 && <DatosEstructurados datos={deLugares(lugares)} />}
      {lugar && <MapaTienda key={lugar._id} latitud={lugar.latitud} longitud={lugar.longitud} />}
      {(error || lugares?.length === 0) && <FotoViva nombre="campo" encuadre={encuadre} className="ubicacion__fondo" />}
      <div className="ubicacion__ficha">
        <h1>Ubicación</h1>
        {lugares?.length > 1 && (
          <div className="ubicacion__lugares" role="group" aria-label="Tiendas">
            {lugares.map((l, i) => (
              <button key={l._id} type="button" aria-pressed={i === elegido} onClick={() => setElegido(i)}>
                {l.nombre}
              </button>
            ))}
          </div>
        )}
        {lugar && <Ficha lugar={lugar} />}
        {lugares?.length === 0 && (
          <>
            <p>Compra en línea y recibe tu pedido en tu domicilio. Si necesitas algo más, escríbenos.</p>
            <Link to="/contact" className="boton">
              Escríbenos
            </Link>
          </>
        )}
        {error && !lugares && (
          <>
            <p role="alert">{mensajeDeError(error, 'No pudimos cargar la dirección. Revisa tu conexión e inténtalo de nuevo.')}</p>
            <button type="button" className="boton" onClick={() => refetch()}>
              Reintentar
            </button>
          </>
        )}
      </div>
    </section>
  );
}

export default UbicacionPage;
