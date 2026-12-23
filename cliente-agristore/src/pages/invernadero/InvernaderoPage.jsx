import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProductsRequest } from '../../api/products';
import { useCategories } from '../../context/CategoryContext';
import { ENVIO_GRATIS_DESDE, formatoPrecio } from '../../lib/formato';
import EscenaControl from './EscenaControl.jsx';
import '../../estilos/invernadero.css';

// Piezas de la foto, con su lugar en ella
const PIEZAS = [
  { texto: 'Controlador ESP32 con Wi-Fi', left: 46.8, top: 20 },
  { texto: '2 ventiladores', left: 18.5, top: 87 },
  { texto: 'Bomba de riego', left: 73, top: 14 },
  { texto: 'Servo para la ventana', left: 90, top: 57 },
  { texto: 'Sensor de temperatura y humedad', left: 70.6, top: 75 },
  { texto: 'Sensor de luz', left: 84, top: 79.5 },
  { texto: 'Fuente de 12 V y 2 A', left: 45, top: 87 },
];

const PASOS = [
  { titulo: 'Conéctalo', texto: 'Coloca los sensores, conecta la fuente de 12 V y dale acceso a tu red Wi-Fi.' },
  { titulo: 'Agrégalo a tu cuenta', texto: 'Escribe el código impreso en el dispositivo, ponle nombre y genera su clave.' },
  { titulo: 'Contrólalo', texto: 'El panel se actualiza cada 3 segundos y te dice si el equipo sigue en línea.' },
];

const MOVIMIENTOS = [
  ['18:40', 'Ventana', 'Cerrada'],
  ['12:05', 'Ventilador', 'Encendido'],
  ['07:45', 'Riego', 'Inactivo'],
  ['07:30', 'Riego', 'Activo'],
  ['07:12', 'Ventana', 'Abierta'],
];

// Lo que se compra aparte: se muestra mientras exista en el catálogo
const AMPLIACIONES = [
  { busca: /humedad de suelo/i, texto: 'Mide la humedad del sustrato. Se vende aparte del kit.' },
  { busca: /relés/i, texto: 'Suma bombas, extractores o luces.' },
];

function InvernaderoPage() {
  const { categories } = useCategories();
  const [productos, setProductos] = useState([]);
  const categoria = categories.find((c) => /iot/i.test(c.name))?._id;

  useEffect(() => {
    if (!categoria) return undefined;
    let vigente = true;
    getProductsRequest({ category: categoria })
      .then(({ data }) => vigente && setProductos(data))
      .catch(() => {}); // sin precios, los botones llevan al catálogo
    return () => {
      vigente = false;
    };
  }, [categoria]);

  const kit = productos.find((p) => /^kit\b/i.test(p.name));
  const rutaKit = kit ? `/products/${kit._id}` : '/catalog?q=kit';
  const ampliaciones = AMPLIACIONES.flatMap(({ busca, texto }) => {
    const producto = productos.find((p) => p !== kit && busca.test(p.name));
    return producto ? [{ producto, texto }] : [];
  });

  return (
    <div className="tuinv">
      <EscenaControl>
        <h1>Controla tu invernadero desde el celular</h1>
        <p>Mira la temperatura y la humedad, y mueve el riego, los ventiladores y la ventana sin estar ahí.</p>
        <Link to={rutaKit} className="boton">
          {kit ? `Ver el kit, ${formatoPrecio(kit.price)}` : 'Ver el kit'}
        </Link>
      </EscenaControl>

      <section className="kit">
        <h2 className="titulo">Qué trae el kit</h2>
        <div className="kit__foto">
          <picture>
            <source media="(max-width: 760px)" type="image/avif" srcSet="/img/escenas/kit-movil.avif" />
            <source media="(max-width: 760px)" srcSet="/img/escenas/kit-movil.webp" />
            <source type="image/avif" srcSet="/img/escenas/kit.avif" />
            <img src="/img/escenas/kit.webp" alt="Las piezas del kit AgriStore sobre una mesa" loading="lazy" width="1800" height="860" />
          </picture>
          <ul>
            {PIEZAS.map(({ texto, left, top }) => (
              <li key={texto} style={{ '--x': `${left}%`, '--y': `${top}%` }}>
                {texto}
              </li>
            ))}
          </ul>
        </div>
        {kit && (
          <div className="kit__compra">
            <div>
              <h3>{kit.name}</h3>
              {kit.price >= ENVIO_GRATIS_DESDE && <p>Con envío gratis</p>}
            </div>
            <span className="precio">{formatoPrecio(kit.price)}</span>
            <Link to={rutaKit} className="boton">
              Ver el kit
            </Link>
          </div>
        )}
      </section>

      <section className="pasos">
        <div>
          <h2 className="titulo">De la caja al celular en tres pasos</h2>
          <div className="alta-ejemplo">
            <header>
              <b>Agregar dispositivo</b>
              <span className="etiqueta-ejemplo">Ejemplo</span>
            </header>
            <dl>
              <dt>Nombre del dispositivo</dt>
              <dd>Invernadero norte</dd>
              <dt>Código del dispositivo (MAC)</dt>
              <dd>AA:BB:CC:DD:EE:FF</dd>
            </dl>
          </div>
        </div>
        <ol>
          {PASOS.map(({ titulo, texto }) => (
            <li key={titulo}>
              <h3>{titulo}</h3>
              <p>{texto}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="historial-ejemplo">
        <div className="historial-ejemplo__hoja">
          <header>
            <b>Historial</b>
            <span className="etiqueta-ejemplo">Ejemplo</span>
          </header>
          <ul>
            {MOVIMIENTOS.map(([hora, que, como]) => (
              <li key={hora}>
                <time>{hora}</time>
                <b>{que}</b>
                <span>{como}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="titulo">Cada movimiento queda registrado</h2>
          <p>
            Revisa a qué hora se abrió la ventana o se activó el riego, y filtra por tipo de acción. Ningún otro cliente puede
            verlo ni moverlo.
          </p>
        </div>
      </section>

      {ampliaciones.length > 0 && (
        <section className="ampliar">
          <img src="/img/categorias/kits-iot.webp" alt="" loading="lazy" width="900" height="900" />
          <div>
            <h2 className="titulo">Amplíalo cuando lo necesites</h2>
            <ul>
              {ampliaciones.map(({ producto, texto }) => (
                <li key={producto._id}>
                  <div>
                    <h3>
                      <Link to={`/products/${producto._id}`}>{producto.name}</Link>
                    </h3>
                    <p>{texto}</p>
                  </div>
                  <span className="precio">{formatoPrecio(producto.price)}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}

export default InvernaderoPage;
