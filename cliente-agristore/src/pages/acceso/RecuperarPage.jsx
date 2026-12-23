import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { forgotPasswordRequest } from '../../api/auth';
import Turnstile from '../../components/seguridad/Turnstile';
import CampoTexto from '../../components/ui/CampoTexto.jsx';
import { useCaptcha } from '../../hooks/useCaptcha';
import { CORREO, limpio } from '../../lib/correo';
import { mensajeDeError } from '../../lib/formato';

const ESPERA = { verificando: 'Verificando…', enviando: 'Enviando…' };
const enfocar = (titulo) => titulo?.focus(); // el lector de pantalla anuncia que cambió la pantalla

function RecuperarPage() {
  const { captchaRef, estado, enviar } = useCaptcha();
  const { register, handleSubmit, reset, formState } = useForm();
  const [enviadoA, setEnviadoA] = useState(null);
  const [fallo, setFallo] = useState(null);

  if (enviadoA) {
    return (
      <>
        <h1 ref={enfocar} tabIndex={-1}>
          Revisa tu correo
        </h1>
        {/* No dice si la cuenta existe: así nadie averigua quién compra aquí */}
        <p>
          Si <b>{enviadoA}</b> tiene una cuenta, en unos minutos recibirás el enlace. Vence en 30 minutos.
        </p>
        <p className="acceso__nota">¿No llega? Busca en correo no deseado o revisa que esté bien escrito.</p>
        <Link to="/login" className="boton">
          Volver a entrar
        </Link>
        <p className="acceso__otro">
          <button
            type="button"
            className="enlace"
            onClick={() => {
              reset();
              setEnviadoA(null);
            }}
          >
            Usar otro correo
          </button>
        </p>
      </>
    );
  }

  const pedirEnlace = handleSubmit(async ({ email }) => {
    setFallo(null);
    try {
      await enviar((token) => forgotPasswordRequest(email, token));
      setEnviadoA(email);
    } catch (error) {
      setFallo(mensajeDeError(error, 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  return (
    <>
      <h1>Recupera tu contraseña</h1>
      <p>Escribe el correo de tu cuenta y te enviaremos un enlace para elegir una nueva.</p>
      {fallo && (
        <p className="acceso__aviso acceso__aviso--mal" role="alert">
          {fallo}
        </p>
      )}
      <form onSubmit={pedirEnlace} noValidate>
        <CampoTexto
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          error={formState.errors.email?.message}
          {...register('email', { setValueAs: limpio, required: 'Escribe tu correo', pattern: CORREO })}
        />
        <Turnstile ref={captchaRef} action="recover" />
        <button type="submit" className="boton" disabled={estado !== 'listo'}>
          {ESPERA[estado] ?? 'Enviar enlace'}
        </button>
      </form>
      <p className="acceso__otro">
        <Link to="/login" className="enlace">
          Volver a entrar
        </Link>
      </p>
    </>
  );
}

export default RecuperarPage;
