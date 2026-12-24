import { mensajeDeError } from '../../lib/formato';
import '../../estilos/info.css';

// Muestra lo que trajo una consulta: huecos mientras llega, reintento si falló, `vacio` si no hay
// nada y, con datos, lo que devuelva `children(datos)`.
function Consultado({ consulta, vacio, children }) {
  const { data, error, refetch } = consulta;

  if (data) return data.length === 0 ? <p className="consultado">{vacio}</p> : children(data);
  if (error) {
    return (
      <div className="consultado" role="alert">
        <p>{mensajeDeError(error, 'No pudimos cargar esta parte. Revisa tu conexión e inténtalo de nuevo.')}</p>
        <button type="button" className="boton" onClick={() => refetch()}>
          Reintentar
        </button>
      </div>
    );
  }
  return (
    <div className="consultado consultado--hueco" role="status" aria-busy="true">
      <span className="solo-lectores">Cargando…</span>
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

export default Consultado;
