import { Link } from 'react-router-dom';
import Encabezado from '../../components/admin/Encabezado.jsx';
import { Buscar, Pestanas } from '../../components/admin/Filtros.jsx';
import PieDeLista from '../../components/admin/PieDeLista.jsx';
import { Abrir, Celda, Fila, Principal, Tabla } from '../../components/admin/Tabla.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { POR_PAGINA, usePendientes } from '../../consultas/admin';
import { useCategorias } from '../../consultas/categorias';
import { useProductos } from '../../consultas/productos';
import { useFiltros } from '../../hooks/useFiltros';
import { formatoPrecio } from '../../lib/formato';
import { precioVigente } from '../../lib/precios';

const POCAS = 5;

const Existencias = ({ stock }) => {
  if (stock === 0) return <b className="pocas">Agotado</b>;
  if (stock <= POCAS) return <b className="pocas">{stock === 1 ? 'Queda 1' : `Quedan ${stock}`}</b>;
  return (
    <>
      {stock}
      <span className="solo-angosto"> en existencia</span>
    </>
  );
};

function ProductosPage() {
  const { leer, pagina, hay, poner } = useFiltros();
  const ver = leer('ver', ['agotarse', 'oferta']);
  const categoria = leer('categoria');
  const { data, error, refetch } = useProductos(
    {
      q: leer('q'),
      category: categoria,
      lowStock: ver === 'agotarse' ? 'true' : undefined,
      onSale: ver === 'oferta' ? 'true' : undefined,
      sort: ver === 'agotarse' ? 'existencias' : 'nombre',
      page: pagina,
      limit: POR_PAGINA,
    },
    { conservar: true, staleTime: 0 },
  );
  const { data: pendientes } = usePendientes();
  const { categorias } = useCategorias();

  return (
    <>
      <Encabezado titulo="Productos" nota={data && `${data.total} ${data.total === 1 ? 'producto' : 'productos'}`}>
        <Link to="nuevo" className="boton">
          Nuevo producto
        </Link>
      </Encabezado>
      <div className="filtros">
        <Buscar texto="Buscar producto" />
        <select className="campo con-flecha" aria-label="Categoría" value={categoria ?? ''} onChange={(e) => poner({ categoria: e.target.value })}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <Pestanas
          param="ver"
          etiqueta="Filtrar productos"
          opciones={[
            ['', 'Todos'],
            ['agotarse', 'Por agotarse', pendientes?.porAgotarse],
            ['oferta', 'En oferta'],
          ]}
        />
      </div>
      <Consultado consulta={{ data: data?.productos, error, refetch }} vacio={hay ? 'Ningún producto coincide.' : 'Todavía no hay productos. Agrega el primero.'}>
        {(productos) => (
          <Tabla tipo="productos" etiqueta="Productos" columnas={['', 'Nombre', 'Categoría', 'Precio', 'Existencias', '']}>
            {productos.map((p) => (
              <Fila key={p._id}>
                <Celda de="foto">{p.images?.[0] ? <img src={p.images[0]} alt="" width="56" height="56" loading="lazy" /> : <i />}</Celda>
                <Celda de="nombre">
                  <Principal a={p._id}>{p.name}</Principal>
                </Celda>
                <Celda de="categoria">{p.category?.name ?? 'Sin categoría'}</Celda>
                <Celda de="precio">
                  {formatoPrecio(precioVigente(p))}
                  {p.offer && (
                    <small>
                      <span className="solo-lectores">antes </span>
                      <s>{formatoPrecio(p.price)}</s>
                    </small>
                  )}
                </Celda>
                <Celda de="existencias">
                  <Existencias stock={p.stock} />
                </Celda>
                <Celda de="accion">
                  <Abrir>Editar</Abrir>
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

export default ProductosPage;
