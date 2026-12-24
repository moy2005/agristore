import { useGuardarTexto } from '../../consultas/admin';
import { toast } from '../../lib/avisos';
import { mensajeDeError } from '../../lib/formato';
import Interruptor from '../ui/Interruptor.jsx';
import Asa from './Asa.jsx';

// Renglón de una pregunta o una política: se arrastra, se enciende o apaga y se edita. `children` es su enlace o botón
function RenglonTexto({ ruta, texto, titulo, detalle, asa, arrastrando, children }) {
  const { mutate: guardar, isPending, variables } = useGuardarTexto(ruta);
  const { _id, estado } = texto;
  return (
    <li className="fila renglon-texto" data-orden={_id} data-arrastrando={arrastrando || undefined}>
      <Asa {...asa(_id, titulo)} />
      <div>
        {children}
        <p>{detalle}</p>
      </div>
      <Interruptor
        activo={isPending ? variables.estado : estado !== false}
        alCambiar={(si) => guardar({ _id, estado: si }, { onError: (error) => toast.error(mensajeDeError(error, 'No se guardó. Revisa tu conexión e inténtalo de nuevo.')) })}
        aria-label={`${titulo}, a la vista en la tienda`}
      />
      <span className="enlace" aria-hidden="true">
        Editar
      </span>
    </li>
  );
}

export default RenglonTexto;
