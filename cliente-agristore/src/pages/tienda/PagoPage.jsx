import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AvisoDatos, { EnOtraPestana } from '../../components/legal/AvisoDatos.jsx';
import Resumen from '../../components/tienda/Resumen.jsx';
import CampoTexto from '../../components/ui/CampoTexto.jsx';
import { useCrearPedido, useMisPedidos } from '../../consultas/pedidos';
import { pedirPorIds } from '../../consultas/productos';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { toast } from '../../lib/avisos';
import { limpio } from '../../lib/correo';
import { formatoPrecio, mensajeDeError } from '../../lib/formato';
import { medir } from '../../lib/medicion';
import Foto from '../../components/ui/Foto.jsx';
import '../../estilos/pago.css';

// Mismas reglas que el servidor (direccionSchema en pedidos.schema.js)
const texto = (falta, min) => ({
  setValueAs: limpio,
  ...(falta && { required: falta }),
  ...(min && { minLength: { value: min, message: 'Está incompleto' } }),
});

const CAMPOS = [
  { name: 'nombre', etiqueta: 'Nombre de quien recibe', autoComplete: 'name', maxLength: 120, ancho: 3, reglas: texto('Escribe quién lo recibe', 3) },
  {
    name: 'telefono',
    etiqueta: 'Teléfono',
    type: 'tel',
    autoComplete: 'tel',
    maxLength: 20,
    ancho: 3,
    reglas: { ...texto('Escribe un teléfono'), pattern: { value: /^\+?[\d\s-]{10,20}$/, message: 'Escribe los 10 dígitos' } },
  },
  { name: 'calle', etiqueta: 'Calle y número', autoComplete: 'address-line1', maxLength: 200, ancho: 6, reglas: texto('Escribe la calle y el número', 3) },
  {
    name: 'cp',
    etiqueta: 'Código postal',
    inputMode: 'numeric',
    autoComplete: 'postal-code',
    maxLength: 5,
    ancho: 2,
    corto: true,
    reglas: { ...texto('Escribe el código postal'), pattern: { value: /^\d{5}$/, message: 'Son 5 números' } },
  },
  { name: 'colonia', etiqueta: 'Colonia', opcional: true, autoComplete: 'address-line2', maxLength: 120, ancho: 4, corto: true, reglas: texto() },
  { name: 'ciudad', etiqueta: 'Ciudad o municipio', autoComplete: 'address-level2', maxLength: 120, ancho: 3, corto: true, reglas: texto('Escribe la ciudad', 2) },
  { name: 'estado', etiqueta: 'Estado', autoComplete: 'address-level1', maxLength: 80, ancho: 3, corto: true, reglas: texto('Escribe el estado', 2) },
  {
    name: 'referencias',
    etiqueta: 'Referencias para la entrega',
    opcional: true,
    autoComplete: 'off',
    maxLength: 300,
    ancho: 6,
    ayuda: 'Color de la casa, entre qué calles o quién puede recibir.',
    reglas: texto(),
  },
];

// La tienda cambió desde que se armó el carrito
const CAMBIO_LA_TIENDA = ['OUT_OF_STOCK', 'PRODUCT_NOT_FOUND', 'PRICE_CHANGED'];

const Lineas = ({ items }) => (
  <ul className="pago__lineas">
    {items.map((i) => (
      <li key={i._id}>
        {i.image ? <Foto src={i.image} ancho={56} /> : <i />}
        <div>
          {i.name}
          <span>
            {i.quantity} × {formatoPrecio(i.price)}
          </span>
        </div>
        <b>{formatoPrecio(i.price * i.quantity)}</b>
      </li>
    ))}
  </ul>
);

function PagoPage() {
  const { items, subtotal, envio, total, vaciar, ponerAlDia } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { mutateAsync: crearPedido } = useCrearPedido();
  const { data: anteriores } = useMisPedidos({ porPagina: 1 });
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);
  const avisoEnPantalla = useRef(null);

  const { register, handleSubmit, reset, formState } = useForm({
    defaultValues: { nombre: `${user.realName} ${user.lastName}`.trim(), telefono: user.phoneNumber ?? '' },
  });
  const { errors } = formState;

  // Quien ya compró no vuelve a escribir su dirección: se propone la última, sin pisar lo que ya escribió
  const ultima = anteriores?.pedidos[0]?.direccion;
  useEffect(() => {
    if (ultima) reset(ultima, { keepDirtyValues: true });
  }, [ultima, reset]);

  // El aviso sale arriba y el botón está abajo: se lleva a la persona a leerlo
  useEffect(() => {
    if (aviso) avisoEnPantalla.current?.focus();
  }, [aviso]);

  if (items.length === 0 && !enviando) return <Navigate to="/cart" replace />;

  const revisarCarrito = async (motivo) => {
    const ids = items.map((i) => i._id);
    let cambios = [];
    try {
      const productos = await pedirPorIds(ids);
      cambios = ponerAlDia(productos, ids);
      // Sin nada que comprar, esta página lleva al carrito vacío: el motivo se dice en un aviso
      if (!productos.some((p) => p.stock > 0)) toast.warning('Lo que llevabas se agotó');
    } catch {
      // Sin conexión el carrito queda igual y el servidor vuelve a revisar al confirmar
    }
    setAviso({ cambios: cambios.length ? cambios : [`${motivo}.`] });
  };

  const confirmar = handleSubmit(async (direccion) => {
    setEnviando(true);
    setAviso(null);
    try {
      const { _id, correoEnviado } = await crearPedido({
        items: items.map((i) => ({ product: i._id, quantity: i.quantity })),
        direccion,
        totalVisto: total,
      });
      medir('pedido');
      vaciar();
      navigate(`/cuenta/pedidos/${_id}`, { replace: true, state: { recibido: true, correoEnviado } });
    } catch (error) {
      const data = error.response?.data;
      if (CAMBIO_LA_TIENDA.includes(data?.code)) await revisarCarrito(data.message);
      // Sin respuesta no se sabe si el pedido alcanzó a registrarse: confirmar otra vez podría duplicarlo
      else setAviso(error.response ? { texto: mensajeDeError(error) } : { sinRespuesta: true });
      setEnviando(false);
    }
  });

  return (
    <section className="pago">
      <h1>Finalizar compra</h1>
      {aviso && (
        <div className="nota-error" role="alert" tabIndex={-1} ref={avisoEnPantalla}>
          {aviso.texto}
          {aviso.sinRespuesta && (
            <>
              <b>Se cortó la conexión y no sabemos si tu pedido se registró.</b> Antes de confirmar otra vez, revisa <Link to="/cuenta/pedidos">Mis pedidos</Link>.
            </>
          )}
          {aviso.cambios && (
            <>
              <b>Tu carrito cambió; revisa el total antes de confirmar.</b>
              {aviso.cambios.map((c) => (
                <p key={c}>{c}</p>
              ))}
            </>
          )}
        </div>
      )}
      <form className="pago__columnas" onSubmit={confirmar} noValidate>
        <div>
          <h2>¿A dónde lo enviamos?</h2>
          <div className="pago__campos">
            {CAMPOS.map(({ name, reglas, ancho, corto, ...campo }) => (
              <div key={name} style={{ '--ancho': ancho }} data-corto={corto || undefined}>
                <CampoTexto {...campo} error={errors[name]?.message} {...register(name, reglas)} />
              </div>
            ))}
          </div>
          <div className="pago__metodo">
            <h2>Pago</h2>
            <p>Pago simulado: al confirmar, tu pedido queda registrado como pagado y no se hace ningún cobro. No te pedimos datos de tarjeta.</p>
          </div>
        </div>
        <Resumen titulo="Tu pedido" subtotal={subtotal} envio={envio} total={total} antes={<Lineas items={items} />}>
          <button type="submit" className="boton" disabled={enviando}>
            {enviando ? 'Confirmando…' : 'Confirmar pedido'}
          </button>
          <Link to="/cart" className="enlace">
            Volver al carrito
          </Link>
          <p>
            Al confirmar aceptas los <EnOtraPestana a="/terminos">términos y condiciones</EnOtraPestana>.
          </p>
          <AvisoDatos de="pedido" />
        </Resumen>
      </form>
    </section>
  );
}

export default PagoPage;
