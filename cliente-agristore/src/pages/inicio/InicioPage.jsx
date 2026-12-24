import { Link } from 'react-router-dom';
import DatosEstructurados from '../../components/cabeza/DatosEstructurados.jsx';
import LienzoInvernadero from '../../components/invernadero/LienzoInvernadero.jsx';
import { Brote } from '../../components/marca/Logo.jsx';
import TarjetaProducto from '../../components/producto/TarjetaProducto.jsx';
import { useProductos } from '../../consultas/productos';
import { useCategorias } from '../../consultas/categorias';
import { categoriasDeInicio, MAXIMO_EN_INICIO } from '../../lib/categorias';
import { deEmpresa } from '../../lib/datosEstructurados';
import { rutaDeCategoria } from '../../lib/direcciones';
import { tramo } from '../../lib/escena/curvas';
import { COSTO_ENVIO, ENVIO_GRATIS_DESDE, formatoPrecio } from '../../lib/formato';
import { precioVigente } from '../../lib/precios';
import Portada from './Portada.jsx';
import Foto from '../../components/ui/Foto.jsx';
import '../../estilos/inicio.css';

// El mosaico siempre cierra completo: la primera categoría es grande y, según cuántas
// haya, algunas ocupan el doble de ancho.
const ANCHAS = { 1: [], 2: [], 3: [1, 2], 4: [1], 5: [], 6: [1, 4, 5], 7: [5, 6], 8: [5] };
const claseMosaico = (i, total) => {
  if (i === 0 || total === 2) return 'mosaico__grande';
  return ANCHAS[total]?.includes(i) ? 'mosaico__ancha' : undefined;
};

const vistaInvernadero = (W, H) => {
  const FO = Math.min(W * 0.794, H * 0.857);
  return { VX: W / 2, HO: H * 0.5214, FO };
};

// La ventana del techo se abre al llegar a esta parte de la página
const escenaInvernadero = (t) => ({
  t: t ?? 9,
  sol: 1,
  crece: 1,
  casa: 1,
  ventana: t === null ? 1 : tramo(t, 1, 1.6),
  giro: 1.1,
  vel: 0,
  agua: 0,
  humedo: 0.6,
  senal: 1,
});

// Un pedido real del catálogo que alcanza el envío gratis
const ejemploDeEnvio = (productos) => {
  const p = productos.find((x) => precioVigente(x) >= 100 && precioVigente(x) < ENVIO_GRATIS_DESDE);
  if (!p) return null;
  const cantidad = Math.ceil(ENVIO_GRATIS_DESDE / precioVigente(p));
  return { nombre: p.name, cantidad, total: formatoPrecio(precioVigente(p) * cantidad) };
};

function InicioPage() {
  const { categorias: todas, cargado } = useCategorias();
  const categorias = categoriasDeInicio(todas);

  const { data, isError } = useProductos({ featured: true, sort: 'precio_asc', page: 1, limit: 4 });
  const productos = isError ? [] : data?.productos; // sin definir mientras llegan

  const ejemplo = ejemploDeEnvio(productos ?? []);

  return (
    <div className="inicio">
      <DatosEstructurados datos={deEmpresa()} />
      <Portada categorias={categorias} />

      {(categorias.length > 0 || !cargado) && (
        <section className="inicio__seccion">
          <div className="inicio__cabeza">
            <h2 className="titulo">Compra por categoría</h2>
            <Link to="/catalog" className="enlace">
              Ver todas las categorías
            </Link>
          </div>
          <ul className="mosaico" aria-busy={!cargado}>
            {!cargado &&
              Array.from({ length: MAXIMO_EN_INICIO }, (_, i) => (
                <li key={i} className={`mosaico__hueco ${claseMosaico(i, MAXIMO_EN_INICIO) ?? ''}`} />
              ))}
            {categorias.map((c, i) => (
              <li key={c._id} className={claseMosaico(i, categorias.length)}>
                <Link to={rutaDeCategoria(c)}>
                  {c.image ? (
                    <Foto src={c.image} ancho={900} sizes={claseMosaico(i, categorias.length) ? '(max-width: 760px) 92vw, 46vw' : '(max-width: 760px) 45vw, 23vw'} loading="lazy" />
                  ) : (
                    <span className="mosaico__sin-foto">
                      <Brote />
                    </span>
                  )}
                  <span className="mosaico__nombre">{c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {productos?.length !== 0 && (
        <section className="inicio__seccion inicio__seccion--niebla">
          <div className="inicio__cabeza">
            <h2 className="titulo">Para tu próxima siembra</h2>
          </div>
          {/* Se recorre con el dedo en el celular; con teclado, tabulando por los productos */}
          <div className="fila-productos" aria-busy={!productos}>
            {productos
              ? productos.map((p) => <TarjetaProducto key={p._id} producto={p} sizes="(max-width: 1000px) 248px, 24vw" />)
              : [1, 2, 3, 4].map((n) => <div key={n} className="tarjeta-hueco" />)}
          </div>
        </section>
      )}

      <section className="inicio__invernadero sobre-oscuro">
        <div>
          <h2 className="titulo">Abre la ventana sin ir al invernadero</h2>
          <p>
            El kit AgriStore mide temperatura, humedad y luz, y mueve el riego, los ventiladores y la ventana cuando tú lo pides
            desde el celular.
          </p>
          <Link to="/tu-invernadero" className="enlace">
            Conoce el control del invernadero
          </Link>
        </div>
        <LienzoInvernadero vista={vistaInvernadero} escena={escenaInvernadero} />
      </section>

      <section className="inicio__seccion inicio__envio">
        <div>
          <h2 className="titulo">Envío gratis desde {formatoPrecio(ENVIO_GRATIS_DESDE)}</h2>
          <p>
            En compras menores el envío cuesta {formatoPrecio(COSTO_ENVIO)}. Puedes llenar tu carrito sin crear una cuenta; solo
            te la pedimos al pagar.
          </p>
        </div>
        {ejemplo && (
          <dl className="cuenta-ejemplo">
            <div>
              <dt>
                {ejemplo.nombre},&nbsp;{ejemplo.cantidad}
              </dt>
              <dd>{ejemplo.total}</dd>
            </div>
            <div>
              <dt>Envío</dt>
              <dd>Gratis</dd>
            </div>
            <div>
              <dt>Total</dt>
              <dd>{ejemplo.total}</dd>
            </div>
          </dl>
        )}
      </section>
    </div>
  );
}

export default InicioPage;
