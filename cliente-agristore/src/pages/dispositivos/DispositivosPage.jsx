import { useState } from 'react';
import { Link } from 'react-router-dom';
import DialogoAgregar from '../../components/dispositivos/DialogoAgregar.jsx';
import DialogoClave from '../../components/dispositivos/DialogoClave.jsx';
import EscenaEquipo from '../../components/dispositivos/EscenaEquipo.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { useDispositivos } from '../../consultas/dispositivos';
import { useAhora } from '../../hooks/useAhora';
import { toast } from '../../lib/avisos';
import { antiguedad, controlesDe, enLinea } from '../../lib/invernadero/equipo';
import { desdeCuando } from '../../lib/tiempo';
import '../../estilos/dispositivos.css';

const vista = (W, H) => ({ VX: W / 2, HO: H * 0.56, FO: H * 0.72 });
const LECTURAS = [
  ['Temperatura', 'temperatura', '°C'],
  ['Aire', 'humedad', '%'],
  ['Suelo', 'humedadSuelo', '%'],
];

const conexionDe = (estado, ahora) => {
  if (!estado) return 'Aún no envía datos';
  return enLinea(estado, ahora) ? 'En línea' : `Sin conexión ${desdeCuando(antiguedad(estado, ahora))}`;
};

function Equipo({ dispositivo, ahora }) {
  const { name, macAddress, estado } = dispositivo;
  const conectado = enLinea(estado, ahora);
  return (
    <li className="equipo" data-conectado={conectado || undefined}>
      <EscenaEquipo controles={controlesDe(estado)} conectado={conectado} vista={vista} />
      <div>
        <h2>{name}</h2>
        <p className="equipo__conexion" data-sin-datos={!estado || undefined}>{conexionDe(estado, ahora)}</p>
        {estado && (
          <dl>
            {LECTURAS.map(([texto, clave, unidad]) => (
              <div key={clave}>
                <dt>{texto}</dt>
                <dd>
                  {Math.round(estado[clave])}
                  <small>{unidad}</small>
                </dd>
              </div>
            ))}
          </dl>
        )}
        <Link to={`/cuenta/dispositivos/${encodeURIComponent(macAddress)}`} className="boton-contorno boton-contorno--grande" aria-label={`Abrir panel de ${name}`}>
          Abrir panel
        </Link>
      </div>
    </li>
  );
}

const SinDispositivos = ({ alAgregar }) => (
  <div className="cuenta__vacio">
    <EscenaEquipo controles={controlesDe(null)} conectado={false} vista={(W, H) => ({ VX: W / 2, HO: H * 0.6, FO: H * 0.62 })} />
    <h2>Conecta tu invernadero</h2>
    <p>Agrega tu equipo para ver sus lecturas y controlar la ventana, el riego y los ventiladores desde aquí.</p>
    <button type="button" className="boton" onClick={alAgregar}>
      Agregar dispositivo
    </button>
    <p>
      ¿Aún no tienes equipo?{' '}
      <Link to="/tu-invernadero" className="enlace">
        Conoce el kit
      </Link>
    </p>
  </div>
);

function DispositivosPage() {
  const { data, error, refetch } = useDispositivos();
  const ahora = useAhora(5000);
  const [agregando, setAgregando] = useState(false);
  const [conClave, setConClave] = useState(null);

  const alAgregar = (nuevo) => {
    toast.success(`${nuevo.name} ya está en tu cuenta`);
    if (nuevo.clave) setConClave(nuevo); // el servidor exige clave: se entrega de una vez
  };

  return (
    <>
      <header className="cuenta__encabezado">
        <h1>Mis dispositivos</h1>
        {data?.length > 0 && (
          <button type="button" className="boton" onClick={() => setAgregando(true)}>
            Agregar<span className="solo-ancho">&nbsp;dispositivo</span>
          </button>
        )}
      </header>
      {data?.length === 0 ? (
        <SinDispositivos alAgregar={() => setAgregando(true)} />
      ) : (
        <Consultado consulta={{ data, error, refetch }}>
          {(dispositivos) => (
            <ul className="equipos">
              {dispositivos.map((d) => (
                <Equipo key={d._id} dispositivo={d} ahora={ahora} />
              ))}
            </ul>
          )}
        </Consultado>
      )}
      {agregando && <DialogoAgregar alAgregar={alAgregar} alCerrar={() => setAgregando(false)} />}
      {conClave && <DialogoClave nombre={conClave.name} clave={conClave.clave} alCerrar={() => setConClave(null)} />}
    </>
  );
}

export default DispositivosPage;
