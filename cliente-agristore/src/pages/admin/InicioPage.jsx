import { Link } from 'react-router-dom';
import Consultado from '../../components/info/Consultado.jsx';
import { useInicio } from '../../consultas/admin';
import { cambio, conMayuscula, mesCorto, mesLargo, mesMini, numero, pesos, pesosCortos } from '../../lib/reportes/textos';
import { formatoDia } from '../../lib/tiempo';
import Foto from '../../components/ui/Foto.jsx';
import '../../estilos/inicio-admin.css';

// Cómo va el mes contra el anterior a esta misma altura
function Comparado({ mes, meses }) {
  const anterior = mesLargo(meses.at(-2).mes);
  const diferencia = cambio(mes.ingresos, mes.anterior);
  if (diferencia === null) return <p>{conMayuscula(anterior)} no tenía ventas a esta misma fecha.</p>;
  if (diferencia === 0) return <p>Igual que en {anterior} a esta misma fecha</p>;
  return (
    <p>
      <b>
        {numero(Math.abs(diferencia))}% {diferencia > 0 ? 'más' : 'menos'}
      </b>{' '}
      que en {anterior} a esta misma fecha
    </p>
  );
}

function Barras({ meses }) {
  const maximo = Math.max(...meses.map((m) => m.ingresos));
  const mejor = meses.findIndex((m) => m.ingresos === maximo);
  return (
    <ol className="barras" aria-label="Ingresos de los últimos 12 meses">
      {meses.map(({ mes, ingresos }, i) => (
        <li key={mes} data-mejor={(maximo > 0 && i === mejor) || undefined} data-actual={i === meses.length - 1 || undefined}>
          <b>{pesosCortos(ingresos)}</b>
          <i style={{ '--alto': maximo > 0 ? ingresos / maximo : 0 }} />
          <span aria-hidden="true">
            <span className="barras__corto">{mesCorto(mes)}</span>
            <span className="barras__mini">{mesMini(mes)}</span>
          </span>
          <span className="solo-lectores">{mesLargo(mes)}</span>
        </li>
      ))}
    </ol>
  );
}

function Vendido({ datos: { mes, anio, meses } }) {
  const total = pesos(mes.ingresos);
  return (
    <section className="vendido sobre-oscuro">
      <div className="vendido__cabeza">
        <div>
          <h1>Vendido en {mesLargo(meses.at(-1).mes)}</h1>
          <strong style={{ '--letras': total.length }}>{total}</strong>
          <Comparado mes={mes} meses={meses} />
        </div>
        <dl>
          <div>
            <dt>En todo {anio.anio}</dt>
            <dd>{pesos(anio.ingresos)}</dd>
          </div>
          <div>
            <dt>Pedidos</dt>
            <dd>{numero(anio.pedidos)}</dd>
          </div>
          <div>
            <dt>Compra promedio</dt>
            <dd>{pesos(anio.promedio)}</dd>
          </div>
        </dl>
      </div>
      <Barras meses={meses} />
    </section>
  );
}

const Renglon = ({ de, dato }) => (
  <li>
    {de}
    {dato && <b>{dato}</b>}
  </li>
);

const Pendiente = ({ total, uno, varios, a, accion, principal = false, children }) => (
  <section>
    <h2>
      <b>{numero(total)}</b>
      <span>{total === 1 ? uno : varios}</span>
    </h2>
    {total > 0 && <ul>{children}</ul>}
    <Link to={a} className={principal && total > 0 ? 'boton' : 'boton-contorno'}>
      {accion}
    </Link>
  </section>
);

const quedan = (n) => (n === 0 ? 'Agotado' : n === 1 ? 'Queda 1' : `Quedan ${n}`);

const PorHacer = ({ datos: { pedidos, mensajes, productos } }) => (
  <div className="por-hacer">
    <Pendiente total={pedidos.total} uno="pedido por enviar" varios="pedidos por enviar" a="/admin/pedidos?estado=pagado" accion="Ver pedidos" principal>
      {pedidos.lista.map((p) => (
        <Renglon key={p.id} de={p.nombre} dato={pesos(p.total)} />
      ))}
    </Pendiente>
    <Pendiente total={mensajes.total} uno="mensaje sin leer" varios="mensajes sin leer" a="/admin/mensajes?leidos=no" accion={mensajes.total === 1 ? 'Leer mensaje' : 'Leer mensajes'}>
      {mensajes.lista.map((m) => (
        <Renglon key={m.id} de={m.nombre} dato={formatoDia(m.fecha)} />
      ))}
      {mensajes.total === 1 && <Renglon de={mensajes.lista[0].asunto} />}
    </Pendiente>
    <Pendiente total={productos.total} uno="producto por agotarse" varios="productos por agotarse" a="/admin/productos?ver=agotarse" accion="Revisar existencias">
      {productos.lista.map((p) => (
        <Renglon key={p.id} de={p.nombre} dato={quedan(p.existencias)} />
      ))}
    </Pendiente>
  </div>
);

const MasVendido = ({ productos }) => (
  <section className="mas-vendido">
    <div>
      <h2>Lo más vendido este año</h2>
      <Link to="/admin/reportes" className="enlace">
        Ver reportes
      </Link>
    </div>
    <ol>
      {productos.map((p) => (
        <li key={p.id}>
          {p.imagen ? <Foto src={p.imagen} ancho={320} loading="lazy" /> : <i />}
          <b>
            {numero(p.piezas)} <small>{p.piezas === 1 ? 'pieza' : 'piezas'}</small>
          </b>
          <span>{p.nombre}</span>
        </li>
      ))}
    </ol>
  </section>
);

function InicioPage() {
  const consulta = useInicio();
  return (
    <Consultado consulta={consulta}>
      {(datos) => (
        <div className="inicio-admin">
          <Vendido datos={datos} />
          <PorHacer datos={datos} />
          {datos.masVendidos.length > 0 && <MasVendido productos={datos.masVendidos} />}
        </div>
      )}
    </Consultado>
  );
}

export default InicioPage;
