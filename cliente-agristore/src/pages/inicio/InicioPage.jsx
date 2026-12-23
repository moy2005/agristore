import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProductsRequest } from '../../api/products';
import LienzoInvernadero from '../../components/invernadero/LienzoInvernadero.jsx';
import { Brote } from '../../components/marca/Logo.jsx';
import TarjetaProducto from '../../components/producto/TarjetaProducto.jsx';
import { useCategories } from '../../context/CategoryContext';
import { categoriasDeInicio, MAXIMO_EN_INICIO } from '../../lib/categorias';
import { tramo } from '../../lib/escena/curvas';
import { COSTO_ENVIO, ENVIO_GRATIS_DESDE, formatoPrecio } from '../../lib/formato';
import Portada from './Portada.jsx';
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
  const p = productos.find((x) => x.price >= 100 && x.price < ENVIO_GRATIS_DESDE);
  if (!p) return null;
  const cantidad = Math.ceil(ENVIO_GRATIS_DESDE / p.price);
  return { nombre: p.name, cantidad, total: formatoPrecio(p.price * cantidad) };
};

function InicioPage() {
  const { categories, cargado } = useCategories();
  const [productos, setProductos] = useState(null); // null: todavía no llegan
  const categorias = categoriasDeInicio(categories);

  useEffect(() => {
    let vigente = true;
    getProductsRequest({ featured: true, sort: 'precio_asc', page: 1, limit: 4 })
      .then(({ data }) => vigente && setProductos(data))
      .catch(() => vigente && setProductos([]));
    return () => {
      vigente = false;
    };
  }, []);

  const ejemplo = ejemploDeEnvio(productos ?? []);

  return (
    <div className="inicio">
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
                <Link to={`/catalog?category=${c._id}`}>
                  {c.image ? (
                    <img src={c.image} alt="" loading="lazy" width="900" height="900" />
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
              ? productos.map((p) => <TarjetaProducto key={p._id} producto={p} />)
              : [1, 2, 3, 4].map((n) => <div key={n} className="fila-productos__hueco" />)}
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
