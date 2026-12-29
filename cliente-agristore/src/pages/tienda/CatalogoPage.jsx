import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import Cabeza from '../../components/cabeza/Cabeza.jsx';
import DatosEstructurados from '../../components/cabeza/DatosEstructurados.jsx';
import TarjetaProducto from '../../components/producto/TarjetaProducto.jsx';
import Paginas from '../../components/tienda/Paginas.jsx';
import Buscador from '../../components/ui/Buscador.jsx';
import Icono from '../../components/ui/Icono.jsx';
import { useProductos } from '../../consultas/productos';
import { useCategorias } from '../../consultas/categorias';
import { conProductos } from '../../lib/categorias';
import { deMigas } from '../../lib/datosEstructurados';
import { categoriaDe, rutaDeCategoria } from '../../lib/direcciones';
import { mensajeDeError } from '../../lib/formato';
import { fotoParaCompartir, LADO_COMPARTIR } from '../../lib/fotos';
import { conCambios, leerFiltros, leerOrden, leerPagina, ORDENES, POR_PAGINA } from './filtros';
import Filtros from './Filtros.jsx';
import HojaFiltros from './HojaFiltros.jsx';
import '../../estilos/catalogo.css';

const DESCRIPCION = 'Semillas, fertilizantes, riego, sustratos, herramienta y equipo para invernadero. Filtra por categoría y precio, y recíbelo en tu domicilio.';

function CatalogoPage() {
  const { categoria: tramo } = useParams();
  const [params, setParams] = useSearchParams();
  const { categorias, consulta: consultaCategorias } = useCategorias();
  const [hojaAbierta, setHojaAbierta] = useState(false);

  const categoria = tramo && categoriaDe(categorias, tramo);
  const filtros = { ...leerFiltros(params), ...(categoria && { category: categoria._id }) };
  const sort = leerOrden(params);
  const pagina = leerPagina(params);
  const consulta = useProductos(
    { ...filtros, sort, page: pagina, limit: POR_PAGINA },
    { conservar: true, enabled: !tramo || Boolean(categoria) },
  );
  const { data, isPlaceholderData } = consulta;
  // La categoría de la dirección se reconoce con la lista de categorías: sin ella no hay qué pedir
  const { error, refetch } = tramo && consultaCategorias.error && !categoria ? consultaCategorias : consulta;

  const cambiar = (cambios) => setParams(conCambios(params, cambios), { preventScrollReset: true });
  const enlacePagina = (n) => ({ search: conCambios(params, { page: n > 1 && String(n) }).toString() });

  if (consultaCategorias.data) {
    // Una categoría que ya no existe o cambió de nombre lleva al catálogo completo
    if (tramo && !categoria) return <Navigate to="/catalog" replace />;
    // Enlaces anteriores: /catalog?category=<id>
    if (params.has('category')) {
      const pedida = categorias.find((c) => c._id === params.get('category'));
      return <Navigate to={{ pathname: pedida ? rutaDeCategoria(pedida) : '/catalog', search: conCambios(params, { category: '' }).toString() }} replace />;
    }
  }

  const { q, ...restantes } = filtros;
  const cuantosFiltros = Object.keys(restantes).length;
  const productos = data?.productos;
  const total = data?.total;
  const ultima = Math.max(1, Math.ceil((total ?? 0) / POR_PAGINA));

  // Una página que ya no existe (se agotaron resultados o la dirección es vieja) lleva a la última
  if (total > 0 && pagina > ultima && !isPlaceholderData) return <Navigate to={enlacePagina(ultima)} replace />;

  const paraFiltros = { params, filtros, categorias: conProductos(categorias), alCambiar: cambiar };
  const nadaEncontrado = total === 0 && !isPlaceholderData;

  const ruta = categoria ? rutaDeCategoria(categoria) : '/catalog';
  // Solo se ofrecen a los buscadores el catálogo y sus categorías, no cada combinación de filtros
  const conFiltros = Boolean(sort) || cuantosFiltros > (categoria ? 1 : 0);

  return (
    <div className="catalogo">
      <Cabeza
        titulo={(q ? `Buscar «${q}»` : (categoria?.name ?? 'Catálogo')) + (pagina > 1 ? `, página ${pagina}` : '')}
        descripcion={categoria ? categoria.description : DESCRIPCION}
        ruta={pagina > 1 ? `${ruta}?page=${pagina}` : ruta}
        imagen={categoria?.image ? { src: fotoParaCompartir(categoria.image), ancho: LADO_COMPARTIR, alto: LADO_COMPARTIR, alt: categoria.name } : undefined}
        sinIndexar={Boolean(q) || conFiltros}
      />
      {categoria && <DatosEstructurados datos={[deMigas([['Catálogo', '/catalog'], [categoria.name, ruta]])]} />}
      <div className="catalogo__buscador">
        <Buscador key={q} variante="catalogo" inicial={q} />
      </div>

      <header className="catalogo__cabeza">
        <div>
          <h1 className="titulo">{nadaEncontrado && q ? `No encontramos «${q}»` : q ? `«${q}»` : (categoria?.name ?? 'Catálogo')}</h1>
          <p role="status">
            {error
              ? ''
              : total === undefined
                ? 'Buscando productos'
                : nadaEncontrado && q
                  ? 'Revisa cómo está escrito o busca con una palabra más general.'
                  : `${total} ${total === 1 ? 'producto' : 'productos'}${q && categoria ? ` en ${categoria.name}` : ''}`}
          </p>
        </div>
        {!(nadaEncontrado && q) && (
          <div className="catalogo__acciones">
            <button type="button" className="campo catalogo__filtrar" onClick={() => setHojaAbierta(true)}>
              <Icono nombre="filtros" tamano={20} />
              Filtrar{cuantosFiltros > 0 && ` (${cuantosFiltros})`}
            </button>
            <label className="catalogo__orden">
              <span>Ordenar por</span>
              <select className="campo con-flecha" value={sort ?? ''} onChange={(e) => cambiar({ sort: e.target.value })}>
                {q && <option value="">Más parecidos</option>}
                {ORDENES.map(([valor, texto]) => (
                  // Sin elegir nada, el API entrega los más recientes
                  <option key={valor} value={!q && valor === 'recientes' ? '' : valor}>
                    {texto}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </header>

      <aside className="catalogo__lado" aria-label="Filtros">
        <Filtros {...paraFiltros} />
      </aside>

      <div className="catalogo__resultados">
        {(q || cuantosFiltros > 0) && !nadaEncontrado && (
          <Link to="/catalog" preventScrollReset className="enlace catalogo__quitar">
            {q ? 'Ver todo el catálogo' : 'Quitar filtros'}
          </Link>
        )}
        {error && !productos ? (
          <div className="catalogo__vacio" role="alert">
            <h2>No pudimos cargar los productos</h2>
            <p>{mensajeDeError(error, 'Revisa tu conexión e inténtalo de nuevo.')}</p>
            <button type="button" className="boton" onClick={() => refetch()}>
              Reintentar
            </button>
          </div>
        ) : nadaEncontrado ? (
          <div className="catalogo__vacio">
            {!q && (
              <>
                <h2>Ningún producto cumple estos filtros</h2>
                <p>Amplía el precio o quita algún filtro.</p>
              </>
            )}
            <Link to="/catalog" className="boton">
              Ver todo el catálogo
            </Link>
          </div>
        ) : (
          <div className="catalogo__rejilla" aria-busy={!productos || isPlaceholderData}>
            {productos
              ? productos.map((p, i) => <TarjetaProducto key={p._id} producto={p} lugar={i} nivel="h2" />)
              : Array.from({ length: POR_PAGINA }, (_, i) => <div key={i} className="tarjeta-hueco" />)}
          </div>
        )}
        <Paginas actual={pagina} ultima={ultima} enlace={enlacePagina} />
      </div>

      {hojaAbierta && <HojaFiltros {...paraFiltros} total={isPlaceholderData ? undefined : total} alCerrar={() => setHojaAbierta(false)} />}
    </div>
  );
}

export default CatalogoPage;
