import { Link, useSearchParams } from 'react-router-dom';
import Consultado from '../../components/info/Consultado.jsx';
import Paginas from '../../components/tienda/Paginas.jsx';
import Icono from '../../components/ui/Icono.jsx';
import { useMisPedidos } from '../../consultas/pedidos';
import { ESTADOS_PEDIDO, formatoPrecio } from '../../lib/formato';
import { formatoDiaMes } from '../../lib/tiempo';
import Foto from '../../components/ui/Foto.jsx';

const POR_PAGINA = 10;

const tituloDe = ([primero, ...otros]) => {
  if (!otros.length) return primero.name;
  return `${primero.name} y ${otros.length} ${otros.length === 1 ? 'producto' : 'productos'} más`;
};

const Fila = ({ pedido }) => (
  <li>
    <Link to={`/cuenta/pedidos/${pedido._id}`} className="fila-pedido">
      <span className="fila-pedido__fotos">
        {pedido.items.slice(0, 3).map((i) => (i.image ? <Foto key={i.product} src={i.image} ancho={76} loading="lazy" /> : <i key={i.product} />))}
      </span>
      <span className="fila-pedido__texto">
        <b>{tituloDe(pedido.items)}</b>
        <span>
          {pedido.numero}, <span>{formatoDiaMes(pedido.createdAt)}</span>
        </span>
      </span>
      <span className="fila-pedido__estado" data-estado={pedido.estado}>
        <b>{ESTADOS_PEDIDO[pedido.estado]?.etiqueta}</b>
        <span>{formatoDiaMes(pedido.estadoDesde)}</span>
      </span>
      <span className="precio">{formatoPrecio(pedido.total)}</span>
      <Icono nombre="derecha" tamano={20} />
    </Link>
  </li>
);

const SinPedidos = () => (
  <div className="cuenta__vacio">
    <Foto src="/img/productos/charola-de-germinacion-200-cavidades.webp" ancho={220} />
    <h2>Aún no has comprado</h2>
    <p>Cuando hagas un pedido, aquí verás en qué va.</p>
    <Link to="/catalog" className="boton">
      Ver catálogo
    </Link>
  </div>
);

function PedidosPage() {
  const [params] = useSearchParams();
  const pagina = Math.max(1, Math.trunc(Number(params.get('page'))) || 1);
  const { data, error, refetch } = useMisPedidos({ pagina, porPagina: POR_PAGINA });

  return (
    <>
      <header className="cuenta__encabezado">
        <h1>Mis pedidos</h1>
      </header>
      {data?.total === 0 ? (
        <SinPedidos />
      ) : (
        <>
          <Consultado consulta={{ data: data?.pedidos, error, refetch }} vacio="En esta página no hay pedidos.">
            {(pedidos) => (
              <ul className="lista-pedidos">
                {pedidos.map((p) => (
                  <Fila key={p._id} pedido={p} />
                ))}
              </ul>
            )}
          </Consultado>
          {data && <Paginas actual={pagina} ultima={Math.ceil(data.total / POR_PAGINA)} enlace={(n) => (n === 1 ? '/cuenta/pedidos' : `?page=${n}`)} />}
        </>
      )}
    </>
  );
}

export default PedidosPage;
