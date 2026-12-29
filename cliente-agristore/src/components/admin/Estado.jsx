import { useState } from 'react';
import { useCambiarEstado } from '../../consultas/admin';
import { toast } from '../../lib/avisos';
import { ESTADOS_PEDIDO } from '../../lib/formato';
import Confirmar from '../ui/Confirmar.jsx';

export const Estado = ({ estado }) => (
  <span className="estado" data-estado={estado}>
    {ESTADOS_PEDIDO[estado].etiqueta}
  </span>
);

const SIGUIENTE = {
  pagado: { estado: 'enviado', texto: 'enviado', pregunta: '¿Ya salió este pedido?', detalle: 'verá que va en camino y ya no podrá cancelarlo.' },
  enviado: { estado: 'entregado', texto: 'entregado', pregunta: '¿Ya se entregó este pedido?', detalle: 'verá que llegó y el pedido quedará cerrado.' },
};

// Pasa el pedido a su siguiente estado. No hay vuelta atrás: se pregunta antes
export function Avanzar({ pedido, className, largo = false }) {
  const [preguntando, setPreguntando] = useState(false);
  const { mutateAsync: cambiar } = useCambiarEstado(pedido._id);
  const paso = SIGUIENTE[pedido.estado];
  if (!paso) return null;
  return (
    <>
      <button type="button" className={className} onClick={() => setPreguntando(true)} aria-label={largo ? undefined : `Marcar ${paso.texto}, pedido ${pedido.numero}`}>
        Marcar {largo && 'como '}
        {paso.texto}
      </button>
      {preguntando && (
        <Confirmar
          titulo={paso.pregunta}
          texto={`${pedido.direccion?.nombre ?? 'Quien compró'} ${paso.detalle} No se puede deshacer.`}
          si={`Marcar ${paso.texto}`}
          haciendo="Guardando…"
          alCerrar={() => setPreguntando(false)}
          alConfirmar={async () => {
            await cambiar(paso.estado);
            toast.success(`${pedido.numero} quedó como ${paso.texto}`);
          }}
        />
      )}
    </>
  );
}
