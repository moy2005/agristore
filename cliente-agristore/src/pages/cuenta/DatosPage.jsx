import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import ReglasContrasena from '../../components/acceso/ReglasContrasena.jsx';
import CampoTexto from '../../components/ui/CampoTexto.jsx';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../lib/avisos';
import { validarContrasena } from '../../lib/contrasena';
import { mensajeDeError } from '../../lib/formato';
import { REGLAS_CORREO, REGLAS_TELEFONO, reglasDeNombre } from '../../lib/reglas';

const SIN_RED = 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.';
const CLAVE_MAL = 'No es tu contraseña actual';

const Fallo = ({ children }) =>
  children && (
    <p className="nota-error" role="alert">
      {children}
    </p>
  );

function Datos() {
  const { user, updateUser } = useAuth();
  const [fallo, setFallo] = useState(null);
  const valores = { realName: user.realName, lastName: user.lastName, email: user.email, phoneNumber: user.phoneNumber };
  const { register, handleSubmit, control, setError, reset, formState } = useForm({ defaultValues: valores });
  const { errors, isSubmitting } = formState;
  const correo = useWatch({ control, name: 'email' });
  const cambiaCorreo = correo.trim().toLowerCase() !== user.email.toLowerCase();

  const guardar = handleSubmit(async ({ currentPassword, ...datos }) => {
    setFallo(null);
    try {
      const nuevo = await updateUser(user.id, { ...datos, ...(cambiaCorreo && { currentPassword }) });
      reset({ realName: nuevo.realName, lastName: nuevo.lastName, email: nuevo.email, phoneNumber: nuevo.phoneNumber, currentPassword: '' });
      toast.success('Tus datos se guardaron');
    } catch (error) {
      const codigo = error.response?.data?.code;
      if (codigo === 'EMAIL_IN_USE') setError('email', { message: 'Ya hay una cuenta con este correo' }, { shouldFocus: true });
      else if (codigo === 'INVALID_PASSWORD') setError('currentPassword', { message: CLAVE_MAL }, { shouldFocus: true });
      else setFallo(mensajeDeError(error, SIN_RED));
    }
  });

  return (
    <form onSubmit={guardar} noValidate className="datos">
      <Fallo>{fallo}</Fallo>
      <div className="datos__par">
        <CampoTexto etiqueta="Nombre" autoComplete="given-name" error={errors.realName?.message} {...register('realName', reglasDeNombre('nombre'))} />
        <CampoTexto etiqueta="Apellido" autoComplete="family-name" error={errors.lastName?.message} {...register('lastName', reglasDeNombre('apellido'))} />
      </div>
      <CampoTexto
        etiqueta="Correo electrónico"
        type="email"
        autoComplete="email"
        ayuda={user.role === 'admin' ? 'Con este correo entras.' : 'Con este correo entras y te avisamos de tus pedidos.'}
        error={errors.email?.message}
        {...register('email', REGLAS_CORREO)}
      />
      {cambiaCorreo && (
        <CampoTexto
          etiqueta="Contraseña actual"
          type="password"
          autoComplete="current-password"
          ayuda="La pedimos para confirmar que eres tú quien cambia el correo."
          error={errors.currentPassword?.message}
          {...register('currentPassword', { required: 'Escribe tu contraseña actual', shouldUnregister: true })}
        />
      )}
      <CampoTexto etiqueta="Teléfono" type="tel" autoComplete="tel-national" error={errors.phoneNumber?.message} {...register('phoneNumber', REGLAS_TELEFONO)} />
      <button type="submit" className="boton" disabled={isSubmitting}>
        {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  );
}

function Contrasena() {
  const { user, updateUser } = useAuth();
  const [fallo, setFallo] = useState(null);
  const { register, handleSubmit, control, setError, reset, formState } = useForm({ defaultValues: { currentPassword: '', newPassword: '' } });
  const { errors, isSubmitting } = formState;
  const nueva = useWatch({ control, name: 'newPassword' });

  const cambiar = handleSubmit(async (datos) => {
    setFallo(null);
    try {
      await updateUser(user.id, datos);
      reset();
      toast.success('Tu contraseña cambió');
    } catch (error) {
      if (error.response?.data?.code === 'INVALID_PASSWORD') setError('currentPassword', { message: CLAVE_MAL }, { shouldFocus: true });
      else setFallo(mensajeDeError(error, SIN_RED));
    }
  });

  return (
    <form onSubmit={cambiar} noValidate className="datos">
      <h2>Cambiar contraseña</h2>
      <p>Al cambiarla se cierran tus sesiones en otros aparatos.</p>
      <Fallo>{fallo}</Fallo>
      {/* Para que el administrador de contraseñas sepa de qué cuenta es */}
      <input type="email" autoComplete="username" value={user.email} readOnly hidden />
      <CampoTexto
        etiqueta="Contraseña actual"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword', { required: 'Escribe tu contraseña actual' })}
      />
      <CampoTexto
        etiqueta="Contraseña nueva"
        type="password"
        autoComplete="new-password"
        maxLength={100}
        error={errors.newPassword?.message}
        {...register('newPassword', { required: 'Elige una contraseña', validate: validarContrasena })}
      >
        {nueva && <ReglasContrasena contrasena={nueva} />}
      </CampoTexto>
      <button type="submit" className="boton-contorno boton-contorno--grande" disabled={isSubmitting}>
        {isSubmitting ? 'Cambiando…' : 'Cambiar contraseña'}
      </button>
    </form>
  );
}

function DatosPage() {
  return (
    <>
      <header className="cuenta__encabezado">
        <h1>Mis datos</h1>
      </header>
      <Datos />
      <Contrasena />
    </>
  );
}

export default DatosPage;
