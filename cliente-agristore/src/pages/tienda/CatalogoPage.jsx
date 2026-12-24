import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import TarjetaProducto from '../../components/producto/TarjetaProducto.jsx';
import Paginas from '../../components/tienda/Paginas.jsx';
import Buscador from '../../components/ui/Buscador.jsx';
import Icono from '../../components/ui/Icono.jsx';
import { useProductos } from '../../consultas/productos';
import { useCategorias } from '../../consultas/categorias';
import { conProductos } from '../../lib/categorias';
import { mensajeDeError } from '../../lib/formato';
import { conCambios, leerFiltros, leerOrden, leerPagina, ORDENES, POR_PAGINA } from './filtros';
import Filtros from './Filtros.jsx';
import HojaFiltros from './HojaFiltros.jsx';
import '../../estilos/catalogo.css';

function CatalogoPage() {
  const [params, setParams] = useSearchParams();
  const { categorias } = useCategorias();
  const [hojaAbierta, setHojaAbierta] = useState(false);

  const filtros = leerFiltros(params);
  const sort = leerOrden(params);
  const pagina = leerPagina(params);
  const { data, error, isPlaceholderData, refetch } = useProductos(
    { ...filtros, sort, page: pagina, limit: POR_PAGINA },
    { conservar: true },
  );

  const cambiar = (cambios) => setParams(conCambios(params, cambios), { preventScrollReset: true });
  const enlacePagina = (n) => ({ search: conCambios(params, { page: n > 1 && String(n) }).toString() });

  const { q, ...restantes } = filtros;
  const cuantosFiltros = Object.keys(restantes).length;
  const categoria = categorias.find((c) => c._id === filtros.category);
  const productos = data?.productos;
  const total = data?.total;
  const ultima = Math.max(1, Math.ceil((total ?? 0) / POR_PAGINA));

  // Una página que ya no existe (se agotaron resultados o la dirección es vieja) lleva a la última
  if (total > 0 && pagina > ultima && !isPlaceholderData) return <Navigate to={enlacePagina(ultima)} replace />;

  const paraFiltros = { params, filtros, categorias: conProductos(categorias), alCambiar: cambiar };
  const nadaEncontrado = total === 0 && !isPlaceholderData;

  return (
    <div className="catalogo">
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
              ? productos.map((p) => <TarjetaProducto key={p._id} producto={p} nivel="h2" />)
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
