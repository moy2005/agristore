import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Seguimiento from '../../components/cuenta/Seguimiento.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { PedidoNoEsta } from '../../components/info/NoEsta.jsx';
import Resumen from '../../components/tienda/Resumen.jsx';
import Confirmar from '../../components/ui/Confirmar.jsx';
import Migas from '../../components/ui/Migas.jsx';
import { useCancelarPedido, usePedido } from '../../consultas/pedidos';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../lib/avisos';
import { formatoFecha, formatoPrecio } from '../../lib/formato';
import { formatoDiaHora } from '../../lib/tiempo';
import '../../estilos/cuenta-suelta.css';
import '../../estilos/pedido.css';

const TITULOS = {
  pagado: 'Estamos preparando tu pedido',
  enviado: 'Tu pedido va en camino',
  entregado: 'Entregamos tu pedido',
  cancelado: 'Este pedido se canceló',
};

const Productos = ({ items }) => (
  <>
    <h2>Productos</h2>
    <ul className="pedido__productos">
      {items.map((i) => (
        <li key={i.product}>
          {i.image ? <img src={i.image} alt="" width="84" height="84" loading="lazy" /> : <i />}
          <div>
            <h3>
              <Link to={`/products/${i.product}`}>{i.name}</Link>
            </h3>
            <p>
              {i.quantity} × {formatoPrecio(i.unitPrice)}
            </p>
          </div>
          <span className="precio">{formatoPrecio(i.subtotal)}</span>
        </li>
      ))}
    </ul>
  </>
);

const Entrega = ({ direccion: d }) => (
  <>
    <h2>Entrega</h2>
    <address>
      <b>{d.nombre}</b>, {d.telefono}
      <br />
      {[d.calle, d.colonia].filter(Boolean).join(', ')}
      <br />
      {d.cp} {d.ciudad}, {d.estado}
      {d.referencias && (
        <>
          <br />
          Referencias: {d.referencias}
        </>
      )}
    </address>
  </>
);

// Lo que se puede hacer según el estado: cancelar solo antes del envío
function Acciones({ pedido }) {
  const [preguntando, setPreguntando] = useState(false);
  const { mutateAsync: cancelar } = useCancelarPedido(pedido._id);

  if (pedido.estado === 'pagado') {
    return (
      <>
        <button type="button" className="boton-contorno boton-contorno--grande boton-contorno--peligro" onClick={() => setPreguntando(true)}>
          Cancelar pedido
        </button>
        <p>Puedes cancelarlo mientras no se haya enviado.</p>
        {preguntando && (
          <Confirmar
            titulo="¿Cancelar este pedido?"
            texto="No se podrá recuperar: si cambias de opinión, tendrás que comprar de nuevo."
            si="Cancelar pedido"
            haciendo="Cancelando…"
            peligro
            alCerrar={() => setPreguntando(false)}
            alConfirmar={async () => {
              await cancelar();
              toast.success('Tu pedido se canceló');
            }}
          />
        )}
      </>
    );
  }
  if (pedido.estado === 'enviado') {
    return (
      <p>
        Como ya se envió, no se puede cancelar desde aquí. Si algo cambió,{' '}
        <Link to="/contact" className="enlace">
          escríbenos
        </Link>
        .
      </p>
    );
  }
  return null;
}

const Detalle = ({ pedido }) => (
  <div className="pedido__columnas">
    <div>
      <Productos items={pedido.items} />
      <Entrega direccion={pedido.direccion} />
    </div>
    <Resumen subtotal={pedido.subtotal} envio={pedido.envio} total={pedido.total}>
      {pedido.pago?.referencia && <p>Pago simulado, referencia {pedido.pago.referencia}.</p>}
      <Acciones pedido={pedido} />
    </Resumen>
  </div>
);

// Recién confirmado: primero la buena noticia, después el detalle
function Recibido({ pedido, correoEnviado }) {
  const { user } = useAuth();
  return (
    <>
      <section className="recibido">
        <h1>Recibimos tu pedido</h1>
        <p>
          Es el {pedido.numero}.{' '}
          {correoEnviado ? `Te mandamos la confirmación a ${user.email}.` : 'No pudimos mandarte el correo de confirmación, pero tu pedido está registrado.'}
        </p>
        <Seguimiento historial={pedido.historial} nace />
        <div className="recibido__acciones">
          <Link to="/catalog" className="boton">
            Seguir comprando
          </Link>
          <Link to="/cuenta/pedidos" className="boton-contorno boton-contorno--grande">
            Ver mis pedidos
          </Link>
        </div>
      </section>
      <section className="pedido">
        <Detalle pedido={pedido} />
      </section>
    </>
  );
}

function PedidoPage() {
  const { id } = useParams();
  const { state } = useLocation();
  const { data: pedido, error, refetch } = usePedido(id);

  if (!pedido && [400, 404].includes(error?.response?.status)) {
    return (
      <section className="cuenta-suelta">
        <PedidoNoEsta />
      </section>
    );
  }
  if (pedido && state?.recibido && pedido.estado === 'pagado') return <Recibido pedido={pedido} correoEnviado={state.correoEnviado} />;

  const cancelado = pedido?.historial.find((h) => h.estado === 'cancelado');
  return (
    <section className="pedido">
      <Migas pasos={[['Mis pedidos', '/cuenta/pedidos'], [pedido?.numero ?? 'Pedido']]} />
      {pedido ? (
        <>
          <h1>{TITULOS[pedido.estado]}</h1>
          <p className="pedido__numero">
            Pedido {pedido.numero} del {formatoFecha(pedido.createdAt)}
          </p>
          {pedido.estado === 'cancelado' ? (
            <p className="pedido__cancelado">{cancelado && <b>{formatoDiaHora(cancelado.fecha)}. </b>}No se enviará nada y no se hizo ningún cobro.</p>
          ) : (
            <div className="pedido__seguimiento">
              <Seguimiento historial={pedido.historial} />
            </div>
          )}
          <Detalle pedido={pedido} />
        </>
      ) : (
        <Consultado consulta={{ error, refetch }} />
      )}
    </section>
  );
}

export default PedidoPage;
