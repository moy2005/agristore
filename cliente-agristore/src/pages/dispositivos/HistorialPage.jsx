import { Link, useParams, useSearchParams } from 'react-router-dom';
import Movimientos from '../../components/dispositivos/Movimientos.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { EquipoNoEsta } from '../../components/info/NoEsta.jsx';
import Migas from '../../components/ui/Migas.jsx';
import { useDispositivo, useHistorial, useListaDeEquipos } from '../../consultas/dispositivos';
import { ACCIONES } from '../../lib/invernadero/equipo';
import { inicioDelDia, tituloDelDia } from '../../lib/tiempo';
import '../../estilos/cuenta-suelta.css';
import '../../estilos/historial.css';

const FILTROS = [['', 'Todo'], ...Object.entries(ACCIONES)];

// [[día, movimientos], …] en el mismo orden en que vienen
const porDia = (lista) => {
  const dias = new Map();
  for (const m of lista) {
    const dia = inicioDelDia(m.createdAt).getTime();
    dias.set(dia, [...(dias.get(dia) ?? []), m]);
  }
  return [...dias];
};

// «1 de ventana, 2 de riego»
const contar = (lista) =>
  Object.entries(ACCIONES)
    .map(([accion, nombre]) => [lista.filter((m) => m.accion === accion).length, nombre.toLowerCase()])
    .filter(([n]) => n)
    .map(([n, nombre]) => `${n} de ${nombre}`)
    .join(', ');

function HistorialPage() {
  const { macAddress } = useParams();
  const [params] = useSearchParams();
  const accion = params.get('accion') in ACCIONES ? params.get('accion') : undefined;
  const { data: dispositivo } = useDispositivo(macAddress);
  const lista = useListaDeEquipos();
  const { data, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useHistorial(macAddress, accion);
  if (dispositivo === null) {
    return (
      <section className="cuenta-suelta">
        <EquipoNoEsta />
      </section>
    );
  }

  const movimientos = data?.pages.flatMap((p) => p.movimientos);

  return (
    <section className="cuenta-suelta">
      <Migas pasos={[lista, [dispositivo?.name ?? 'Panel', `${lista[1]}/${encodeURIComponent(macAddress)}`], ['Historial']]} />
      <h1>Historial</h1>
      <nav className="historial__filtros" aria-label="Filtrar movimientos">
        {FILTROS.map(([clave, texto]) => (
          <Link key={texto} to={clave ? `?accion=${clave}` : '.'} relative="path" replace aria-current={(accion ?? '') === clave ? 'true' : undefined}>
            {texto}
          </Link>
        ))}
      </nav>
      <div className="historial">
        <Consultado consulta={{ data: movimientos, error, refetch }} vacio="Todavía no hay movimientos. Aquí verás cada vez que se mueva la ventana, el riego o el ventilador.">
          {(todos) =>
            porDia(todos).map(([dia, delDia], i, dias) => (
              <section key={dia}>
                <header>
                  <h2>{tituloDelDia(dia)}</h2>
                  {/* El último día cargado puede estar a medias: su cuenta sería falsa */}
                  {(i < dias.length - 1 || !hasNextPage) && <span>{contar(delDia)}</span>}
                </header>
                <Movimientos lista={delDia} />
              </section>
            ))
          }
        </Consultado>
        {hasNextPage && (
          <button type="button" className="boton-contorno boton-contorno--grande" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            {isFetchingNextPage ? 'Cargando…' : 'Ver más'}
          </button>
        )}
      </div>
    </section>
  );
}

export default HistorialPage;
