import { Link } from 'react-router-dom';
import Asa from '../../components/admin/Asa.jsx';
import Encabezado from '../../components/admin/Encabezado.jsx';
import { Abrir, Principal } from '../../components/admin/Tabla.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { Brote } from '../../components/marca/Logo.jsx';
import Interruptor from '../../components/ui/Interruptor.jsx';
import { useGuardarCategoria, useOrdenarCategorias } from '../../consultas/admin';
import { useCategorias } from '../../consultas/categorias';
import { useOrden } from '../../hooks/useOrden';
import { toast } from '../../lib/avisos';
import { MAXIMO_EN_INICIO } from '../../lib/categorias';
import { mensajeDeError } from '../../lib/formato';
import Foto from '../../components/ui/Foto.jsx';
import '../../estilos/categorias-admin.css';

const NO_SE_GUARDO = 'No se guardó. Revisa tu conexión e inténtalo de nuevo.';

function Categoria({ categoria, asa, arrastrando }) {
  const { _id, name, image, productos, featured } = categoria;
  const { mutate: guardar, isPending, variables } = useGuardarCategoria(_id);
  const cambiar = (si) => guardar({ featured: si }, { onError: (error) => toast.error(mensajeDeError(error, NO_SE_GUARDO), { grupo: 'inicio' }) });

  return (
    <li className="fila" data-orden={_id} data-arrastrando={arrastrando || undefined}>
      <Asa {...asa(_id, name)} />
      {image ? (
        <Foto src={image} ancho={76} alto={58} loading="lazy" />
      ) : (
        <span className="categorias-admin__sin-foto">
          <Brote />
        </span>
      )}
      <div>
        <Principal a={_id}>{name}</Principal>
      </div>
      <span className="categorias-admin__cuantos">{productos === 1 ? '1 producto' : `${productos} productos`}</span>
      <Interruptor activo={isPending ? variables.featured : featured} alCambiar={cambiar} aria-label={`${name} en el inicio`} />
      <Abrir>Editar</Abrir>
    </li>
  );
}

function Lista({ categorias }) {
  const { mutateAsync: ordenar } = useOrdenarCategorias();
  const { ordenados, lista, asa, arrastrando, dicho } = useOrden(
    categorias,
    (c) => c._id,
    (ids) =>
      ordenar(ids).catch((error) => {
        toast.error(mensajeDeError(error, NO_SE_GUARDO));
        throw error;
      }),
  );
  const enInicio = ordenados.filter((c) => c.featured);
  const ultima = enInicio.length >= MAXIMO_EN_INICIO && enInicio.at(-1)._id;

  return (
    <>
      <div className="tabla__titulos categorias-admin__titulos" aria-hidden="true">
        <span />
        <span />
        <span>Nombre</span>
        <span>Productos</span>
        <span>En el inicio</span>
      </div>
      <ul className="categorias-admin" ref={lista}>
        {ordenados.flatMap((c) => [
          <Categoria key={c._id} categoria={c} asa={asa} arrastrando={arrastrando === c._id} />,
          c._id === ultima && (
            <li key="limite" className="categorias-admin__limite">
              El inicio muestra hasta {MAXIMO_EN_INICIO}. Para agregar otra, apaga una de arriba.
            </li>
          ),
        ])}
      </ul>
      <span className="solo-lectores" aria-live="polite">
        {dicho}
      </span>
    </>
  );
}

function CategoriasPage() {
  const { categorias, consulta } = useCategorias();
  const enInicio = categorias.filter((c) => c.featured).length;
  return (
    <>
      <Encabezado titulo="Categorías" nota={consulta.data && `${categorias.length === 1 ? '1 categoría' : `${categorias.length} categorías`}, ${enInicio} en el inicio`}>
        <Link to="nueva" className="boton">
          Nueva categoría
        </Link>
      </Encabezado>
      <Consultado consulta={consulta} vacio="Todavía no hay categorías. Crea la primera para poder agregar productos.">
        {(lista) => <Lista categorias={lista} />}
      </Consultado>
    </>
  );
}

export default CategoriasPage;
