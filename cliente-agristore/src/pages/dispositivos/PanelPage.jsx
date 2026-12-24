import { Link, useParams } from 'react-router-dom';
import Ajustes from '../../components/dispositivos/Ajustes.jsx';
import Controles from '../../components/dispositivos/Controles.jsx';
import EscenaEquipo from '../../components/dispositivos/EscenaEquipo.jsx';
import GraficaDia from '../../components/dispositivos/GraficaDia.jsx';
import Movimientos from '../../components/dispositivos/Movimientos.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { EquipoNoEsta } from '../../components/info/NoEsta.jsx';
import Migas from '../../components/ui/Migas.jsx';
import { useDispositivo, useEstado, useGrafica, useListaDeEquipos, useMovimientosDesde } from '../../consultas/dispositivos';
import { useAhora } from '../../hooks/useAhora';
import { useControles } from '../../hooks/useControles';
import { antiguedad, enLinea, MEDIDAS } from '../../lib/invernadero/equipo';
import { desdeCuando, haceCuanto, inicioDelDia, momento } from '../../lib/tiempo';
import '../../estilos/cuenta-suelta.css';
import '../../estilos/dispositivos.css';
import '../../estilos/panel.css';

const ULTIMOS = 5;

// El invernadero queda en el hueco entre el título y los controles; en el celular, al centro
const vista = (W, H) => {
  if (window.innerWidth <= 900) return { VX: W / 2 + 8, HO: H * 0.61, FO: Math.min(H * 0.59, W * 0.5) };
  const FO = Math.min(H * 0.7, 450);
  const controles = W - Math.max(20, Math.min(64, W * 0.0445)) - 380;
  return { VX: Math.min(W * 0.486, controles - FO * 0.52 - 16), HO: H * 0.578, FO };
};

const Conexion = ({ estado, sinRed, ahora }) => {
  const edad = antiguedad(estado, ahora);
  if (sinRed && estado) {
    return (
      <p>
        <b>Reconectando…</b> Ves datos de {haceCuanto(edad)}
      </p>
    );
  }
  if (!estado) return <p>Esperando el primer dato</p>;
  if (!enLinea(estado, ahora)) {
    return (
      <p>
        <b>Sin conexión</b> {desdeCuando(edad)}
      </p>
    );
  }
  return (
    <p>
      <b>En línea</b>, actualizado {haceCuanto(edad)}
    </p>
  );
};

// «de las 12:26», pero «del 3 de diciembre»
const de = (fecha) => `de ${momento(fecha)}`.replace(/^de el /, 'del ');

const AvisoDeConexion = ({ estado }) =>
  estado ? (
    <p className="nota-error">
      <b>El equipo no responde.</b> Ves los últimos datos, {de(estado.updatedAt)}. Revisa la corriente y el Wi-Fi; mientras tanto, los cambios pueden no llegar.
    </p>
  ) : (
    <p className="controles__espera">
      <b>Aún no llega ningún dato.</b> Conecta el equipo a la corriente y al Wi-Fi: en cuanto reporte, lo verás aquí.
    </p>
  );

function Lecturas({ estado, conectado, mac }) {
  const { data: dia } = useGrafica(mac);
  return (
    <section className="lecturas" aria-label="Lecturas" data-viejas={!conectado || undefined}>
      {MEDIDAS.map(({ clave, nombre, unidad, nivel }) => {
        const valor = estado?.[clave];
        const hay = Number.isFinite(valor);
        const como = hay && nivel?.(Math.round(valor)); // el mismo número que se lee
        return (
          <div key={clave}>
            <h2>{nombre}</h2>
            <p className="lecturas__valor">
              <b>
                {hay ? Math.round(valor) : '–'}
                {hay && unidad && <small>{unidad}</small>}
              </b>
              {como && <span data-nivel={como}>{como}</span>}
            </p>
            {dia && <GraficaDia nombre={nombre} unidad={unidad} medida={dia.medidas[clave]} desde={dia.desde} hasta={dia.hasta} tramoMin={dia.tramoMin} />}
          </div>
        );
      })}
    </section>
  );
}

function DeHoy({ mac }) {
  const hoy = inicioDelDia().toISOString();
  const { data, error, refetch } = useMovimientosDesde(mac, hoy, ULTIMOS);
  return (
    <div>
      <header>
        <h2>Movimientos de hoy</h2>
        <Link to="historial" className="enlace">
          Ver historial
        </Link>
      </header>
      <Consultado consulta={{ data, error, refetch }} vacio="Hoy no se ha movido nada.">
        {(lista) => <Movimientos lista={lista} />}
      </Consultado>
    </div>
  );
}

function Panel({ dispositivo }) {
  const mac = dispositivo.macAddress;
  const { data: vivo, isError: sinRed } = useEstado(mac);
  const estado = vivo ?? dispositivo.estado; // el de la lista, mientras llega el primero
  const ahora = useAhora(1000);
  const conectado = enLinea(estado, ahora);
  const controles = useControles(mac, estado);
  const lista = useListaDeEquipos();

  return (
    <>
      <section className="panel sobre-oscuro">
        <EscenaEquipo key={estado ? 'con-datos' : 'sin-datos'} controles={controles.mostrado} conectado={conectado} vista={vista} />
        <div className="panel__velo" />
        <div className="panel__texto">
          <Migas pasos={[lista, ['Panel']]} />
          <h1>{dispositivo.name}</h1>
          <Conexion estado={estado} sinRed={sinRed} ahora={ahora} />
        </div>
        <Controles estado={estado} conectado={conectado} {...controles}>
          {!conectado && !(sinRed && estado) && <AvisoDeConexion estado={estado} />}
        </Controles>
      </section>
      <Lecturas estado={estado} conectado={conectado} mac={mac} />
      <section className="panel-abajo">
        <DeHoy mac={mac} />
        <Ajustes dispositivo={dispositivo} />
      </section>
    </>
  );
}

function PanelPage() {
  const { macAddress } = useParams();
  const { data: dispositivo, error, refetch } = useDispositivo(macAddress);
  const lista = useListaDeEquipos();

  if (dispositivo) return <Panel key={macAddress} dispositivo={dispositivo} />;
  return (
    <section className="cuenta-suelta">
      <Migas pasos={[lista, ['Panel']]} />
      {dispositivo === null ? (
        <EquipoNoEsta />
      ) : (
        <Consultado consulta={{ error, refetch }} />
      )}
    </section>
  );
}

export default PanelPage;
