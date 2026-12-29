import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router-dom';
import ReglasContrasena from '../../components/acceso/ReglasContrasena.jsx';
import AvisoDatos, { EnOtraPestana } from '../../components/legal/AvisoDatos.jsx';
import Turnstile from '../../components/seguridad/Turnstile';
import CampoTexto from '../../components/ui/CampoTexto.jsx';
import { useAuth } from '../../context/AuthContext';
import { useCaptcha } from '../../hooks/useCaptcha';
import { toast } from '../../lib/avisos';
import { validarContrasena } from '../../lib/contrasena';
import { destinoDe } from '../../lib/destino';
import { mensajeDeError } from '../../lib/formato';
import { VERSIONES } from '../../lib/legal';
import { medir } from '../../lib/medicion';
import { REGLAS_CORREO, REGLAS_TELEFONO, reglasDeNombre } from '../../lib/reglas';

const ESPERA = { verificando: 'Verificando…', enviando: 'Creando tu cuenta…' };

function CrearCuentaPage() {
  const { user, signup } = useAuth();
  const { state } = useLocation();
  const { captchaRef, estado, enviar } = useCaptcha();
  const { register, handleSubmit, control, setError, formState } = useForm();
  const { errors } = formState;
  const contrasena = useWatch({ control, name: 'password' });
  const [fallo, setFallo] = useState(null);

  if (user) return <Navigate to={destinoDe(user, state)} replace />;

  const crear = handleSubmit(async ({ acepto: _, ...datos }) => {
    setFallo(null);
    try {
      await enviar((token) => signup({ ...datos, terminos: VERSIONES.terminos }, token));
      medir('registro');
      toast.success('Tu cuenta está lista');
    } catch (error) {
      if (error.response?.data?.code === 'EMAIL_IN_USE') {
        setError('email', { type: 'usado', message: 'Ya hay una cuenta con este correo' }, { shouldFocus: true });
      } else setFallo(mensajeDeError(error, 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  return (
    <>
      <h1>Crear cuenta</h1>
      <p>Compra más rápido, sigue tus pedidos y conecta tu invernadero.</p>
      {fallo && (
        <p className="acceso__aviso acceso__aviso--mal" role="alert">
          {fallo}
        </p>
      )}
      <form onSubmit={crear} noValidate>
        <div className="acceso__par">
          <CampoTexto etiqueta="Nombre" autoComplete="given-name" error={errors.realName?.message} {...register('realName', reglasDeNombre('nombre'))} />
          <CampoTexto etiqueta="Apellido" autoComplete="family-name" error={errors.lastName?.message} {...register('lastName', reglasDeNombre('apellido'))} />
        </div>
        <CampoTexto
          etiqueta="Correo electrónico"
          type="email"
          autoComplete="email"
          error={
            errors.email?.type === 'usado' ? (
              <>
                {errors.email.message}.{' '}
                <Link to="/login" state={state}>
                  Entrar
                </Link>
              </>
            ) : (
              errors.email?.message
            )
          }
          {...register('email', REGLAS_CORREO)}
        />
        <CampoTexto
          etiqueta="Teléfono"
          type="tel"
          autoComplete="tel-national"
          ayuda="10 dígitos, para avisarte de tu entrega."
          error={errors.phoneNumber?.message}
          {...register('phoneNumber', REGLAS_TELEFONO)}
        />
        <CampoTexto
          etiqueta="Contraseña"
          type="password"
          autoComplete="new-password"
          maxLength={100}
          error={errors.password?.message}
          {...register('password', { required: 'Elige una contraseña', validate: validarContrasena })}
        >
          <ReglasContrasena contrasena={contrasena} />
        </CampoTexto>
        <label className="casilla">
          <input type="checkbox" aria-invalid={Boolean(errors.acepto)} aria-describedby={errors.acepto && 'acepto-error'} {...register('acepto', { required: 'Marca la casilla para crear tu cuenta' })} />
          <span>
            Acepto los <EnOtraPestana a="/terminos">términos y condiciones</EnOtraPestana> y leí el <EnOtraPestana a="/privacidad">aviso de privacidad</EnOtraPestana>.
          </span>
        </label>
        {errors.acepto && (
          <p id="acepto-error" className="error-campo" role="alert">
            {errors.acepto.message}
          </p>
        )}
        <Turnstile ref={captchaRef} action="register" />
        <button type="submit" className="boton" disabled={estado !== 'listo'}>
          {ESPERA[estado] ?? 'Crear cuenta'}
        </button>
      </form>
      <AvisoDatos de="cuenta" />
      <p className="acceso__otro">
        ¿Ya tienes cuenta?{' '}
        <Link to="/login" state={state} className="enlace">
          Entrar
        </Link>
      </p>
    </>
  );
}

export default CrearCuentaPage;
