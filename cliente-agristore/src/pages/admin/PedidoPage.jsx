import { useState } from 'react';
import { useParams } from 'react-router-dom';
import Encabezado from '../../components/admin/Encabezado.jsx';
import { Avanzar } from '../../components/admin/Estado.jsx';
import { EntregaDePedido, ProductosDePedido } from '../../components/cuenta/PartesDePedido.jsx';
import Seguimiento from '../../components/cuenta/Seguimiento.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import NoEsta from '../../components/info/NoEsta.jsx';
import Resumen from '../../components/tienda/Resumen.jsx';
import Confirmar from '../../components/ui/Confirmar.jsx';
import Migas from '../../components/ui/Migas.jsx';
import { useCambiarEstado } from '../../consultas/admin';
import { usePedido } from '../../consultas/pedidos';
import { useVolver } from '../../hooks/useVolver';
import { toast } from '../../lib/avisos';
import { formatoDiaHora } from '../../lib/tiempo';
import '../../estilos/pedido.css';

const TITULO = { pagado: 'Qué hay que enviar', enviado: 'Qué se envió', entregado: 'Qué se entregó', cancelado: 'Qué se había pedido' };

function Cancelar({ pedido }) {
  const [preguntando, setPreguntando] = useState(false);
  const { mutateAsync: cambiar } = useCambiarEstado(pedido._id);
  return (
    <>
      <button type="button" className="boton-contorno boton-contorno--grande boton-contorno--peligro" onClick={() => setPreguntando(true)}>
        Cancelar pedido
      </button>
      {preguntando && (
        <Confirmar
          titulo="¿Cancelar este pedido?"
          texto="Los productos vuelven a las existencias. No se puede deshacer."
          si="Cancelar pedido"
          haciendo="Cancelando…"
          peligro
          alCerrar={() => setPreguntando(false)}
          alConfirmar={async () => {
            await cambiar('cancelado');
            toast.success(`${pedido.numero} se canceló`);
          }}
        />
      )}
    </>
  );
}

function PedidoPage() {
  const { id } = useParams();
  const volver = useVolver('/admin/pedidos');
  const { data: pedido, error, refetch } = usePedido(id);

  if (!pedido && [400, 404].includes(error?.response?.status)) {
    return <NoEsta titulo="No encontramos este pedido" texto="Revisa que la dirección esté completa." a={volver} enlace="Ver pedidos" />;
  }
  const cancelado = pedido?.historial.find((h) => h.estado === 'cancelado');
  return (
    <>
      <Migas pasos={[['Pedidos', volver], [pedido?.numero ?? 'Pedido']]} />
      {!pedido && <Consultado consulta={{ error, refetch }} />}
      {pedido && (
        <>
          <Encabezado titulo={`Pedido de ${pedido.user ? `${pedido.user.realName} ${pedido.user.lastName}` : pedido.direccion.nombre}`} nota={formatoDiaHora(pedido.createdAt)} />
          <div className="pedido pedido-admin">
            <div>
              {cancelado ? (
                <p className="pedido-admin__cancelado">
                  <b>Cancelado {formatoDiaHora(cancelado.fecha).replace(/^./, (c) => c.toLowerCase())}.</b> No hay nada que enviar.
                </p>
              ) : (
                <div className="pedido-admin__seguimiento">
                  <Seguimiento historial={pedido.historial} />
                </div>
              )}
              <ProductosDePedido items={pedido.items} titulo={TITULO[pedido.estado]} conPiezas />
              <EntregaDePedido direccion={pedido.direccion} correo={pedido.user?.email} />
            </div>
            <Resumen subtotal={pedido.subtotal} envio={pedido.envio} total={pedido.total}>
              <Avanzar pedido={pedido} className="boton" largo />
              {pedido.estado === 'pagado' && <Cancelar pedido={pedido} />}
              {!pedido.user && <p>La cuenta con la que se compró ya no existe.</p>}
            </Resumen>
          </div>
        </>
      )}
    </>
  );
}

export default PedidoPage;
