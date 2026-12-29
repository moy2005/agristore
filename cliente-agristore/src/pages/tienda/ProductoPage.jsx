import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Cabeza from '../../components/cabeza/Cabeza.jsx';
import DatosEstructurados from '../../components/cabeza/DatosEstructurados.jsx';
import Estrellas from '../../components/producto/Estrellas.jsx';
import Migas from '../../components/ui/Migas.jsx';
import Cantidad from '../../components/tienda/Cantidad.jsx';
import { useProducto, useProductos } from '../../consultas/productos';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { toast } from '../../lib/avisos';
import { resumir } from '../../lib/cabeza';
import { deMigas, deProducto } from '../../lib/datosEstructurados';
import { idDeProducto, rutaDeCategoria, rutaDeProducto } from '../../lib/direcciones';
import { COSTO_ENVIO, ENVIO_GRATIS_DESDE, formatoPrecio, mensajeDeError } from '../../lib/formato';
import { fotoParaCompartir, LADO_COMPARTIR } from '../../lib/fotos';
import { medir } from '../../lib/medicion';
import { precioVigente, rebaja, terminaOferta } from '../../lib/precios';
import Resenas from './Resenas.jsx';
import Foto from '../../components/ui/Foto.jsx';
import '../../estilos/detalle.css';

const POCAS = 5;
const existencia = (stock) => {
  if (stock === 0) return 'Agotado por ahora';
  if (stock > POCAS) return 'En existencia';
  return stock === 1 ? 'Queda 1' : `Quedan ${stock}`;
};

function Compra({ producto }) {
  const { user, loading } = useAuth();
  const { agregar, items } = useCart();
  const navigate = useNavigate();
  const [cantidad, setCantidad] = useState(1);

  // Quien administra revisa sus productos: eso no es una visita
  const cuenta = !loading && user?.role !== 'admin';
  useEffect(() => {
    if (cuenta) medir('producto');
  }, [cuenta]);

  if (user?.role === 'admin') return null;
  if (producto.stock === 0) {
    return (
      <Link to={producto.category ? rutaDeCategoria(producto.category) : '/catalog'} className="boton detalle__alterno">
        Ver productos parecidos
      </Link>
    );
  }

  const enCarrito = items.find((i) => i._id === producto._id)?.quantity ?? 0;
  const restantes = Math.max(0, producto.stock - enCarrito);

  const alCarrito = () => {
    const agregados = agregar(producto, cantidad) - enCarrito;
    setCantidad(1);
    if (agregados > 0) {
      toast.success(agregados === 1 ? 'Se agregó al carrito' : `Se agregaron ${agregados} al carrito`, {
        accion: { texto: 'Ver carrito', alPulsar: () => navigate('/cart') },
        grupo: 'carrito',
      });
    } else toast.info('Ya tienes en tu carrito todo lo que queda', { grupo: 'carrito' });
  };

  const comprar = () => {
    if (restantes > 0) agregar(producto, cantidad);
    navigate('/cart');
  };

  return (
    <>
      <div className="detalle__compra">
        <Cantidad valor={Math.min(cantidad, Math.max(1, restantes))} max={restantes} alCambiar={setCantidad} />
        <button type="button" className="boton" onClick={alCarrito}>
          Agregar al carrito
        </button>
      </div>
      <button type="button" className="enlace" onClick={comprar}>
        Comprar ahora
      </button>
    </>
  );
}

function Fotos({ producto }) {
  const [elegida, setElegida] = useState(0);
  const { images = [], name } = producto;
  return (
    <div className="detalle__fotos">
      <div className="detalle__foto">
        {images[elegida] && <Foto src={images[elegida]} alt={name} ancho={900} sizes="(max-width: 900px) 92vw, 48vw" fetchPriority="high" />}
      </div>
      {images.length > 1 && (
        <ul>
          {images.map((src, i) => (
            <li key={src}>
              <button type="button" onClick={() => setElegida(i)} aria-label={`Ver foto ${i + 1}`} aria-current={i === elegida || undefined}>
                <Foto src={src} ancho={96} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Parecidos({ producto }) {
  const { category, _id } = producto;
  // Cuatro, por si uno de ellos es este mismo
  const { data } = useProductos({ category: category?._id, inStock: true, page: 1, limit: 4 }, { enabled: Boolean(category) });
  const otros = data?.productos.filter((p) => p._id !== _id).slice(0, 3) ?? [];
  if (!otros.length) return null;
  return (
    <section className="parecidos">
      <h2>Más en {category.name}</h2>
      <ul>
        {otros.map((p) => (
          <li key={p._id}>
            <Foto src={p.images?.[0]} ancho={132} sizes="(max-width: 760px) 132px, (max-width: 1100px) 30vw, 132px" loading="lazy" />
            <div>
              <h3>
                <Link to={`/products/${p._id}`}>{p.name}</Link>
              </h3>
              <span className="precio">{formatoPrecio(precioVigente(p))}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function SinProducto({ error, alReintentar }) {
  const noExiste = [400, 404].includes(error.response?.status);
  return (
    <section className="detalle detalle--vacio">
      <Cabeza titulo={noExiste ? 'Producto no disponible' : 'Producto'} sinIndexar={noExiste} />
      <h1 className="titulo">{noExiste ? 'Este producto ya no está' : 'No pudimos cargar el producto'}</h1>
      <p>{noExiste ? 'Puede que se haya retirado de la tienda.' : mensajeDeError(error, 'Revisa tu conexión e inténtalo de nuevo.')}</p>
      {noExiste ? (
        <Link to="/catalog" className="boton">
          Ver catálogo
        </Link>
      ) : (
        <button type="button" className="boton" onClick={alReintentar}>
          Reintentar
        </button>
      )}
    </section>
  );
}

function ProductoPage() {
  const id = idDeProducto(useParams().id);
  const { data: producto, error, refetch } = useProducto(id);

  if (error && !producto) return <SinProducto error={error} alReintentar={() => refetch()} />;
  if (!producto) {
    return (
      <div className="detalle" aria-busy="true">
        <span className="solo-lectores" role="status">
          Cargando producto
        </span>
        <div className="detalle__columnas">
          <div className="detalle__foto" />
          <div className="detalle__hueco" />
        </div>
      </div>
    );
  }

  const { name, price, offer, stock, description, category, ficha, reviews, rating, images } = producto;
  const ruta = rutaDeProducto(producto);
  const pasos = [['Catálogo', '/catalog'], ...(category ? [[category.name, rutaDeCategoria(category)]] : [])];

  return (
    // La clave reinicia cantidad y foto al pasar de un producto a otro
    <article key={id}>
      <Cabeza
        titulo={name}
        descripcion={resumir(description)}
        ruta={ruta}
        imagen={images?.[0] && { src: fotoParaCompartir(images[0]), ancho: LADO_COMPARTIR, alto: LADO_COMPARTIR, alt: name }}
      />
      <DatosEstructurados datos={[deProducto(producto), deMigas([...pasos, [name, ruta]])]} />
      <div className="detalle">
        <Migas pasos={pasos} />
        <div className="detalle__columnas">
          <Fotos producto={producto} />
          <div>
            <h1>{name}</h1>
            {reviews.length > 0 && (
              <a href="#resenas" className="detalle__calificacion">
                <Estrellas valor={rating} />
                {reviews.length} {reviews.length === 1 ? 'reseña' : 'reseñas'}
              </a>
            )}
            <p className="detalle__precio">
              <span className="precio">{formatoPrecio(precioVigente(producto))}</span>
              {offer && (
                <>
                  <span className="solo-lectores"> antes </span>
                  <s>{formatoPrecio(price)}</s>
                  <b>−{rebaja(producto)} %</b>
                </>
              )}
            </p>
            {offer && <p className="detalle__termina">{terminaOferta(offer)}</p>}
            <p className={stock > POCAS ? 'detalle__existencia' : 'detalle__existencia detalle__existencia--pocas'}>{existencia(stock)}</p>
            <p className="detalle__descripcion">{description}</p>
            <Compra producto={producto} />
            <p className="detalle__envio">
              <b>Envío de {formatoPrecio(COSTO_ENVIO)}.</b> Es gratis si tu compra llega a {formatoPrecio(ENVIO_GRATIS_DESDE)}.
            </p>
          </div>
        </div>
      </div>

      {ficha?.length > 0 && (
        <section className="producto__franja producto__franja--niebla">
          <h2>Ficha técnica</h2>
          <dl className="ficha">
            {ficha.map(({ etiqueta, valor }) => (
              <div key={etiqueta}>
                <dt>{etiqueta}</dt>
                <dd>{valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <Resenas producto={producto} />
      <Parecidos producto={producto} />
    </article>
  );
}

export default ProductoPage;
