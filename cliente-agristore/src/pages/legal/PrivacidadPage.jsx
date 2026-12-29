import { Link } from 'react-router-dom';
import DocumentoLegal from '../../components/legal/DocumentoLegal.jsx';
import Responsable from '../../components/legal/Responsable.jsx';
import { CLOUDFLARE_ANALYTICS } from '../../config/env';
import { DIAS_LECTURAS, DIAS_SESION, VERSIONES } from '../../lib/legal';

const SECCIONES = [
  [
    'Quién es responsable de tus datos',
    <>
      <p>AgriStore decide para qué se usan tus datos, los cuida y atiende tus solicitudes.</p>
      <Responsable />
    </>,
  ],
  [
    'Qué datos usamos',
    <>
      <dl>
        <div>
          <dt>Al crear tu cuenta</dt>
          <dd>Nombre, apellido, correo, teléfono y contraseña. La contraseña se guarda cifrada y nadie puede leerla.</dd>
        </div>
        <div>
          <dt>Al entrar</dt>
          <dd>Dirección IP y navegador de cada sesión.</dd>
        </div>
        <div>
          <dt>Al comprar</dt>
          <dd>Qué compraste y el nombre, el teléfono y la dirección de quien recibe.</dd>
        </div>
        <div>
          <dt>Al escribirnos</dt>
          <dd>Nombre, correo, teléfono si lo pones, y tu mensaje.</dd>
        </div>
        <div>
          <dt>Al opinar</dt>
          <dd>Tu calificación y tu comentario, que se publican con tu nombre y la inicial de tu apellido.</dd>
        </div>
        <div>
          <dt>Con tu invernadero</dt>
          <dd>El código del equipo, las lecturas de sus sensores y quién movió qué y cuándo.</dd>
        </div>
      </dl>
      <p>No pedimos datos sensibles, como los de salud o religión, ni datos bancarios o de tarjetas.</p>
    </>,
  ],
  [
    'Para qué los usamos',
    <>
      <p>Lo necesario para darte el servicio que pides:</p>
      <ul>
        <li>crear tu cuenta y reconocerte al entrar;</li>
        <li>entregar tus pedidos, darles seguimiento y atender devoluciones;</li>
        <li>responder tus mensajes;</li>
        <li>mostrarte tu invernadero y mover sus equipos cuando lo ordenas;</li>
        <li>evitar fraudes, robots y accesos indebidos;</li>
        <li>cumplir obligaciones legales, como las fiscales.</li>
      </ul>
      <p>
        Solo si lo aceptas: contar las visitas para mejorar la tienda, como explica la <Link to="/cookies">política de cookies</Link>. Si dices que no, todo lo demás funciona igual.
      </p>
      <p>No usamos tus datos para mandarte publicidad.</p>
    </>,
  ],
  [
    'Con quién los compartimos',
    <>
      <p>No vendemos tus datos ni los transferimos a otras empresas para sus propios fines. Solo los entregamos a una autoridad cuando la ley lo exige.</p>
      <p>Para funcionar, la tienda usa estos servicios, que tratan los datos por encargo nuestro y pueden tener sus servidores fuera de México:</p>
      <ul>
        <li>MongoDB Atlas: base de datos;</li>
        <li>Vercel y Netlify: servidores del sitio;</li>
        <li>Cloudflare: comprobación de que no eres un robot{CLOUDFLARE_ANALYTICS && ' y, si la aceptas, medición de visitas'};</li>
        <li>Gmail, de Google: correos de la tienda;</li>
        <li>flespi: mensajes entre tu invernadero y tu panel.</li>
      </ul>
      <p>El mapa de la página Ubicación viene de OpenFreeMap, que recibe tu dirección IP al mostrarlo.</p>
    </>,
  ],
  [
    'Cuánto tiempo los guardamos',
    <dl key="plazos">
      <div>
        <dt>Tu cuenta</dt>
        <dd>Hasta que pidas cancelarla. Tus reseñas siguen publicadas, sin tu nombre.</dd>
      </div>
      <div>
        <dt>Tus pedidos</dt>
        <dd>El tiempo que pidan las leyes fiscales y mercantiles, aunque canceles tu cuenta.</dd>
      </div>
      <div>
        <dt>Tus sesiones</dt>
        <dd>{DIAS_SESION} días desde la última vez que se renovaron.</dd>
      </div>
      <div>
        <dt>Tus mensajes</dt>
        <dd>Un año.</dd>
      </div>
      <div>
        <dt>Lecturas de sensores</dt>
        <dd>{DIAS_LECTURAS} días.</dd>
      </div>
      <div>
        <dt>Movimientos del equipo</dt>
        <dd>Mientras el equipo esté registrado.</dd>
      </div>
    </dl>,
  ],
  [
    'Tus derechos',
    <>
      <p>Puedes acceder a tus datos, rectificarlos, cancelarlos u oponerte a que los usemos (derechos ARCO). También puedes retirar un permiso que nos hayas dado. No cuesta nada.</p>
      <p>
        Tu nombre, correo y teléfono los corriges tú en Mis datos. Para lo demás, escribe al correo de esta página o desde <Link to="/contact">Contacto</Link> con:
      </p>
      <ul>
        <li>tu nombre y un medio para responderte;</li>
        <li>una identificación, o la de quien te representa y el documento que lo acredita;</li>
        <li>qué derecho quieres ejercer y sobre qué datos;</li>
        <li>si es una corrección, el dato correcto y un documento que lo respalde.</li>
      </ul>
      <p>
        Te respondemos en un máximo de 20 días hábiles y, si procede, lo hacemos dentro de los 15 días hábiles siguientes. Cada plazo puede ampliarse una sola vez por el mismo tiempo, y te diremos por qué. La información se entrega por
        correo electrónico.
      </p>
      <p>Si no te respondemos o no estás de acuerdo, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno dentro de los 15 días hábiles siguientes a la respuesta, o desde que venza el plazo para dártela.</p>
    </>,
  ],
  [
    'Cómo limitar su uso',
    <p key="limitar">
      Rechaza la medición con «Configurar cookies», al final de cada página. Para limitar cualquier otro uso, escríbenos desde <Link to="/contact">Contacto</Link>.
    </p>,
  ],
  [
    'Cómo los protegemos',
    <p key="proteccion">
      La información viaja cifrada, las contraseñas no se pueden leer y cada cuenta solo ve lo suyo. Si una falla de seguridad te afectara de forma importante, te avisaremos de inmediato para que puedas protegerte.
    </p>,
  ],
  [
    'Cambios a este aviso',
    <p key="cambios">Publicamos la versión nueva en esta página con su fecha. Si queremos usar tus datos para algo distinto, antes te pediremos permiso.</p>,
  ],
];

const PrivacidadPage = () => (
  <DocumentoLegal
    titulo="Aviso de privacidad"
    version={VERSIONES.privacidad}
    resumen="Usamos tus datos para entregar tus pedidos, responderte y mostrarte tu invernadero. No los vendemos ni los usamos para publicidad, y puedes verlos, corregirlos o cancelarlos."
    secciones={SECCIONES}
  />
);

export default PrivacidadPage;
