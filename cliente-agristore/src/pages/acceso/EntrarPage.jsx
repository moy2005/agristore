import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Turnstile from '../../components/seguridad/Turnstile';
import CampoTexto from '../../components/ui/CampoTexto.jsx';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useCaptcha } from '../../hooks/useCaptcha';
import { CORREO, limpio } from '../../lib/correo';
import { destinoDe } from '../../lib/destino';
import { mensajeDeError } from '../../lib/formato';

const ESPERA = { verificando: 'Verificando…', enviando: 'Entrando…' };

function EntrarPage() {
  const { user, signin } = useAuth();
  const { items } = useCart();
  const { state } = useLocation();
  const { captchaRef, estado, enviar } = useCaptcha();
  const { register, handleSubmit, setFocus, formState } = useForm();
  const [fallo, setFallo] = useState(null); // { texto, datos: el correo o la contraseña están mal }

  if (user) return <Navigate to={destinoDe(user, state)} replace />;

  const paraPagar = state?.from?.pathname === '/checkout' && items.length > 0;
  const piezas = items.reduce((suma, i) => suma + i.quantity, 0);

  const entrar = handleSubmit(async (datos) => {
    setFallo(null);
    try {
      await enviar((token) => signin(datos, token));
    } catch (error) {
      const datosMal = error.response?.data?.code === 'INVALID_CREDENTIALS';
      setFallo({
        datos: datosMal,
        texto: datosMal ? 'El correo o la contraseña no coinciden.' : mensajeDeError(error, 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.'),
      });
      if (datosMal) setFocus('password', { shouldSelect: true });
    }
  });

  return (
    <>
      <h1>Entrar</h1>
      <p>{paraPagar ? 'Entra para terminar tu compra.' : 'Revisa tus pedidos y controla tu invernadero.'}</p>
      {paraPagar && !fallo && (
        <p className="acceso__aviso">
          Tu carrito sigue guardado: {piezas} {piezas === 1 ? 'producto' : 'productos'}.
        </p>
      )}
      {fallo && (
        <p className="acceso__aviso acceso__aviso--mal" role="alert">
          {fallo.texto}
        </p>
      )}
      <form onSubmit={entrar} noValidate>
        <CampoTexto
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          error={formState.errors.email?.message}
          {...register('email', { setValueAs: limpio, required: 'Escribe tu correo', pattern: CORREO })}
        />
        <CampoTexto
          etiqueta="Contraseña"
          type="password"
          autoComplete="current-password"
          error={formState.errors.password?.message}
          mal={Boolean(formState.errors.password || fallo?.datos)}
          {...register('password', { required: 'Escribe tu contraseña' })}
        />
        <Link to="/forgot-password" className="enlace acceso__olvido">
          Olvidé mi contraseña
        </Link>
        <Turnstile ref={captchaRef} action="login" />
        <button type="submit" className="boton" disabled={estado !== 'listo'}>
          {ESPERA[estado] ?? (paraPagar ? 'Entrar y pagar' : 'Entrar')}
        </button>
      </form>
      <p className="acceso__otro">
        ¿Aún no tienes cuenta?{' '}
        <Link to="/register" state={state} className="enlace">
          Crear cuenta
        </Link>
      </p>
    </>
  );
}

export default EntrarPage;
