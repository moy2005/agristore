import Encabezado from '../../components/admin/Encabezado.jsx';
import { Avanzar, Estado } from '../../components/admin/Estado.jsx';
import { Buscar, Pestanas } from '../../components/admin/Filtros.jsx';
import PieDeLista from '../../components/admin/PieDeLista.jsx';
import { Celda, Fila, Principal, Tabla } from '../../components/admin/Tabla.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { usePedidos, usePendientes } from '../../consultas/admin';
import { useFiltros } from '../../hooks/useFiltros';
import { ESTADOS_PEDIDO, formatoPrecio } from '../../lib/formato';
import { formatoDiaHora } from '../../lib/tiempo';

const nombreDe = ({ user, direccion }) => (user ? `${user.realName} ${user.lastName}` : direccion?.nombre);

function PedidosPage() {
  const { leer, pagina, hay } = useFiltros();
  const { data, error, refetch } = usePedidos({ pagina, q: leer('q'), estado: leer('estado', Object.keys(ESTADOS_PEDIDO)) });
  const { data: pendientes } = usePendientes();

  return (
    <>
      <Encabezado titulo="Pedidos" nota={data && (hay ? `${data.total} con este filtro` : `${data.total} en total`)} />
      <div className="filtros">
        <Buscar texto="Número de pedido" />
        <Pestanas
          param="estado"
          etiqueta="Filtrar por estado"
          opciones={[
            ['', 'Todos'],
            ['pagado', 'Pagados', pendientes?.pedidos],
            ['enviado', 'Enviados'],
            ['entregado', 'Entregados'],
            ['cancelado', 'Cancelados'],
          ]}
        />
      </div>
      <Consultado consulta={{ data: data?.lista, error, refetch }} vacio={hay ? 'Ningún pedido coincide.' : 'Todavía no hay pedidos. Aquí aparecerán en cuanto alguien compre.'}>
        {(pedidos) => (
          <Tabla tipo="pedidos" etiqueta="Pedidos" columnas={['Pedido', 'Cliente', 'Artículos', 'Total', 'Estado', '']}>
            {pedidos.map((p) => (
              <Fila key={p._id}>
                <Celda de="nombre">
                  <Principal a={p._id}>{p.numero}</Principal>
                  <small>{formatoDiaHora(p.createdAt)}</small>
                </Celda>
                <Celda de="persona">{nombreDe(p)}</Celda>
                <Celda de="cantidad">{p.items.reduce((suma, i) => suma + i.quantity, 0)}</Celda>
                <Celda de="total">{formatoPrecio(p.total)}</Celda>
                <Celda de="estado">
                  <Estado estado={p.estado} />
                </Celda>
                <Celda de="accion">
                  <Avanzar pedido={p} className="boton-contorno" />
                </Celda>
              </Fila>
            ))}
          </Tabla>
        )}
      </Consultado>
      {data && <PieDeLista total={data.total} />}
    </>
  );
}

export default PedidosPage;
