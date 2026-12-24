import { Link } from 'react-router-dom';
import EncabezadoContenido from '../../../components/admin/EncabezadoContenido.jsx';
import RenglonTexto from '../../../components/admin/RenglonTexto.jsx';
import { Principal } from '../../../components/admin/Tabla.jsx';
import Consultado from '../../../components/info/Consultado.jsx';
import { useOrdenarTextos, useTextos } from '../../../consultas/admin';
import { useOrden } from '../../../hooks/useOrden';
import { toast } from '../../../lib/avisos';
import { formatoFecha, mensajeDeError } from '../../../lib/formato';
import '../../../estilos/contenido-admin.css';

const RUTA = '/politicas';

function Lista({ politicas }) {
  const { mutateAsync: ordenar } = useOrdenarTextos(RUTA);
  const { ordenados, lista, asa, arrastrando, dicho } = useOrden(
    politicas,
    (p) => p._id,
    (ids) =>
      ordenar(ids).catch((error) => {
        toast.error(mensajeDeError(error, 'No se guardó. Revisa tu conexión e inténtalo de nuevo.'));
        throw error;
      }),
  );
  return (
    <>
      <ul className="lista-textos" ref={lista}>
        {ordenados.map((p) => (
          <RenglonTexto key={p._id} ruta={RUTA} texto={p} titulo={p.title} detalle={p.resumen || `Actualizada el ${formatoFecha(p.updatedAt)}`} asa={asa} arrastrando={arrastrando === p._id}>
            <Principal a={p._id}>{p.title}</Principal>
          </RenglonTexto>
        ))}
      </ul>
      <span className="solo-lectores" aria-live="polite">
        {dicho}
      </span>
    </>
  );
}

function PoliticasPage() {
  const { data, error, refetch } = useTextos(RUTA);
  return (
    <>
      <EncabezadoContenido>
        <Link to="nueva" className="boton">
          Nueva política
        </Link>
      </EncabezadoContenido>
      <Consultado consulta={{ data, error, refetch }} vacio="Todavía no hay políticas. Empieza por la de envíos o la de privacidad.">
        {(politicas) => <Lista politicas={politicas} />}
      </Consultado>
    </>
  );
}

export default PoliticasPage;
