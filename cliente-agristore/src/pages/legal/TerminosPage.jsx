import { Link } from 'react-router-dom';
import DocumentoLegal from '../../components/legal/DocumentoLegal.jsx';
import Responsable from '../../components/legal/Responsable.jsx';
import { COSTO_ENVIO, ENVIO_GRATIS_DESDE, formatoPrecio } from '../../lib/formato';
import { VERSIONES } from '../../lib/legal';

const SECCIONES = [
  ['Quién está detrás de AgriStore', <Responsable key="responsable" />],
  [
    'Tu cuenta',
    <>
      <p>Para comprar necesitas ser mayor de edad y crear una cuenta con datos verdaderos. Cuida tu contraseña: lo que se haga desde tu cuenta cuenta como hecho por ti.</p>
      <p>Si crees que alguien más entró, cámbiala en Mis datos. Al hacerlo se cierran las demás sesiones.</p>
    </>,
  ],
  [
    'Productos y precios',
    <>
      <p>Los precios están en pesos mexicanos. El total que ves antes de confirmar es todo lo que se paga: no hay cargos después.</p>
      <p>Cada oferta dice hasta qué día vale. Si un precio o las existencias cambian mientras compras, te avisamos y tú decides antes de confirmar.</p>
      <p>Usa cada insumo como lo indica su etiqueta. La descripción y la ficha técnica no sustituyen esas instrucciones ni la opinión de un agrónomo.</p>
    </>,
  ],
  [
    'Pedidos y pago',
    <>
      <p>El pedido queda hecho cuando lo confirmas y recibe un número. Lo encuentras en Mis pedidos y te mandamos la confirmación por correo.</p>
      <p>Por ahora el pago es simulado: el pedido se registra como pagado, no se hace ningún cobro y no pedimos datos de tarjeta.</p>
    </>,
  ],
  [
    'Envíos',
    <>
      <p>
        El envío cuesta {formatoPrecio(COSTO_ENVIO)} por pedido y es gratis si tu compra llega a {formatoPrecio(ENVIO_GRATIS_DESDE)}. En Mis pedidos ves si está pagado, enviado o entregado.
      </p>
      <p>Revisa que la dirección esté completa: con ella se hace la entrega.</p>
    </>,
  ],
  [
    'Cancelar un pedido',
    <p key="cancelar">
      Lo cancelas tú desde Mis pedidos mientras no se haya enviado. Si ya salió, escríbenos desde <Link to="/contact">Contacto</Link>.
    </p>,
  ],
  [
    'Devoluciones',
    <>
      <p>
        <b>Si cambias de opinión.</b> Tienes cinco días hábiles desde que recibes el producto para avisarnos y devolverlo. Te regresamos lo que pagaste por él; el costo de mandarlo de vuelta corre por tu cuenta. No aplica a productos perecederos.
      </p>
      <p>
        <b>Si el producto falla o no es lo que ofrecimos.</b> Puedes elegir que te lo cambiemos o que te devolvamos tu dinero, además de la bonificación que marca la ley, de al menos 20&nbsp;% de lo que pagaste.
      </p>
      <p>
        En los dos casos escríbenos desde <Link to="/contact">Contacto</Link> con tu número de pedido. Lo pagado se devuelve por el mismo medio con el que pagaste, salvo que aceptes otro.
      </p>
    </>,
  ],
  [
    'Control de tu invernadero',
    <>
      <p>Ver y mover tu invernadero a distancia necesita luz e internet en el lugar. Si se cortan, el equipo deja de recibir tus órdenes y tu panel lo marca como fuera de línea.</p>
      <p>No dejes tu cultivo solo en manos del control a distancia: revísalo también en persona, sobre todo con calor extremo, heladas o cortes de luz.</p>
      <p>El equipo administrador de AgriStore puede ver y mover los equipos registrados para dar soporte.</p>
    </>,
  ],
  ['Reseñas', <p key="resenas">Tu reseña se publica con tu nombre y la inicial de tu apellido. Escribe sobre el producto y sin datos personales tuyos ni de otras personas.</p>],
  [
    'Uso del sitio',
    <p key="uso">
      Los textos, las imágenes y el logotipo son de AgriStore; pide permiso para usarlos. No está permitido entrar a cuentas o equipos ajenos, ni saturar el sitio o buscar cómo saltarse su seguridad.
    </p>,
  ],
  [
    'Quejas y ley aplicable',
    <>
      <p>
        Escríbenos primero y lo resolvemos contigo. También puedes acudir a la Procuraduría Federal del Consumidor (Profeco), por teléfono al 55 5568 8722 o al 800 468 8722, o en{' '}
        <a href="https://www.gob.mx/profeco" target="_blank" rel="noopener noreferrer">
          gob.mx/profeco
        </a>
        .
      </p>
      <p>Estos términos se rigen por las leyes de México. Nada de lo que dicen te quita un derecho que te da la Ley Federal de Protección al Consumidor.</p>
    </>,
  ],
  [
    'Cambios a estos términos',
    <p key="cambios">Si cambian, publicamos la versión nueva en esta página con su fecha. A cada pedido le aplica la versión que estaba publicada cuando lo confirmaste.</p>,
  ],
];

const TerminosPage = () => (
  <DocumentoLegal
    titulo="Términos y condiciones"
    version={VERSIONES.terminos}
    resumen="Ves el total antes de confirmar, cancelas mientras no se haya enviado y tienes cinco días hábiles para devolver lo que recibas."
    secciones={SECCIONES}
  />
);

export default TerminosPage;
