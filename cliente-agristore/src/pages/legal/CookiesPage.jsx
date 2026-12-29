import { Link } from 'react-router-dom';
import DocumentoLegal from '../../components/legal/DocumentoLegal.jsx';
import { CLOUDFLARE_ANALYTICS } from '../../config/env';
import { configurarCookies, useCookies } from '../../lib/cookies';
import { DIAS_SESION, MINUTOS_ACCESO, VERSIONES } from '../../lib/legal';

const ELECCION = { true: 'Ahora mismo aceptas que contemos tus visitas.', false: 'Ahora mismo tus visitas no se cuentan.' };

function TuEleccion() {
  const { eleccion } = useCookies();
  return (
    <>
      <p>{ELECCION[eleccion] ?? 'Mientras no elijas, no contamos tus visitas.'} Puedes cambiarlo cuando quieras, aquí o al final de cada página. Guardamos tu respuesta un año en este navegador.</p>
      <button type="button" className="boton-contorno" onClick={configurarCookies}>
        Configurar cookies
      </button>
    </>
  );
}

const SECCIONES = [
  [
    'Las necesarias',
    <>
      <p>Sin ellas no podrías entrar a tu cuenta ni conservar tu carrito, así que no se pueden apagar.</p>
      <dl>
        <div>
          <dt>access</dt>
          <dd>Cookie que demuestra que entraste a tu cuenta. Dura {MINUTOS_ACCESO} minutos y se renueva sola.</dd>
        </div>
        <div>
          <dt>refresh</dt>
          <dd>Cookie que renueva tu sesión para que no tengas que entrar cada vez. Dura {DIAS_SESION} días.</dd>
        </div>
        <div>
          <dt>sesion</dt>
          <dd>Cookie que solo indica que hay una sesión abierta, sin decir de quién. Dura {DIAS_SESION} días.</dd>
        </div>
        <div>
          <dt>Tu carrito</dt>
          <dd>Se guarda en este navegador hasta que lo vacíes o compres.</dd>
        </div>
        <div>
          <dt>Tus preferencias</dt>
          <dd>Si pausaste las animaciones, si ya viste la entrada del inicio y tu respuesta sobre las cookies.</dd>
        </div>
        <div>
          <dt>Cloudflare Turnstile</dt>
          <dd>Al entrar, crear una cuenta o escribirnos, comprueba que no eres un robot. Recibe tu dirección IP y datos de tu navegador; no guarda cookies.</dd>
        </div>
      </dl>
    </>,
  ],
  [
    'Contar visitas',
    <>
      <p>Solo si lo aceptas. No usa cookies, no guarda quién eres y no sirve para publicidad:</p>
      <ul>
        <li>un contador propio suma cuántas veces al día se abre un producto, se agrega algo al carrito, se confirma un pedido o se crea una cuenta;</li>
        {CLOUDFLARE_ANALYTICS && <li>Cloudflare Web Analytics registra qué páginas se ven, desde qué país y tipo de equipo, y qué tan rápido cargan.</li>}
      </ul>
    </>,
  ],
  ['Tu elección', <TuEleccion key="eleccion" />],
  [
    'Más sobre tus datos',
    <p key="mas">
      Quién responde por ellos, cuánto tiempo se guardan y cómo ejercer tus derechos está en el <Link to="/privacidad">aviso de privacidad</Link>.
    </p>,
  ],
];

const CookiesPage = () => (
  <DocumentoLegal titulo="Política de cookies" version={VERSIONES.cookies} resumen="Usamos las necesarias para tu sesión y tu carrito. Solo contamos visitas si nos das permiso." secciones={SECCIONES} />
);

export default CookiesPage;
