import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { comprobarEnlaceRequest, resetPasswordRequest } from '../../api/auth';
import ReglasContrasena from '../../components/acceso/ReglasContrasena.jsx';
import CampoTexto from '../../components/ui/CampoTexto.jsx';
import { toast } from '../../lib/avisos';
import { validarContrasena } from '../../lib/contrasena';
import { mensajeDeError } from '../../lib/formato';

const esEnlaceMalo = (error) => error?.response?.data?.code === 'INVALID_RESET_TOKEN';

function Formulario({ token, alVencer }) {
  const navigate = useNavigate();
  const { register, handleSubmit, control, formState } = useForm();
  const contrasena = useWatch({ control, name: 'password' });
  const [fallo, setFallo] = useState(null);

  const guardar = handleSubmit(async ({ password }) => {
    setFallo(null);
    try {
      await resetPasswordRequest(token, password);
      toast.success('Guardamos tu contraseña nueva. Ya puedes entrar');
      navigate('/login', { replace: true });
    } catch (error) {
      if (esEnlaceMalo(error)) alVencer();
      else setFallo(mensajeDeError(error, 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  return (
    <>
      <h1>Elige una contraseña nueva</h1>
      <p>Al guardarla se cerrarán las sesiones abiertas en otros dispositivos.</p>
      {fallo && (
        <p className="acceso__aviso acceso__aviso--mal" role="alert">
          {fallo}
        </p>
      )}
      <form onSubmit={guardar} noValidate>
        <CampoTexto
          etiqueta="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          maxLength={100}
          error={formState.errors.password?.message}
          {...register('password', { required: 'Elige una contraseña', validate: validarContrasena })}
        >
          <ReglasContrasena contrasena={contrasena} />
        </CampoTexto>
        <button type="submit" className="boton" disabled={formState.isSubmitting}>
          {formState.isSubmitting ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </form>
    </>
  );
}

// Se abre desde el enlace del correo
function ContrasenaNuevaPage() {
  const { token } = useParams();
  const [vencido, setVencido] = useState(false);
  const { error, isPending, refetch } = useQuery({
    queryKey: ['enlace-contrasena', token],
    queryFn: async ({ signal }) => (await comprobarEnlaceRequest(token, { signal })).data,
    staleTime: Infinity,
    gcTime: 0,
  });

  if (vencido || esEnlaceMalo(error)) {
    return (
      <>
        <h1>Este enlace ya venció</h1>
        <p>Los enlaces duran 30 minutos y sirven una sola vez. Pide uno nuevo y te llegará al mismo correo.</p>
        <Link to="/forgot-password" className="boton">
          Pedir otro enlace
        </Link>
        <p className="acceso__otro">
          <Link to="/login" className="enlace">
            Volver a entrar
          </Link>
        </p>
      </>
    );
  }
  if (error) {
    return (
      <>
        <h1>No pudimos revisar tu enlace</h1>
        <p>{mensajeDeError(error, 'Revisa tu conexión e inténtalo de nuevo.')}</p>
        <button type="button" className="boton" onClick={() => refetch()}>
          Reintentar
        </button>
      </>
    );
  }
  if (isPending) {
    return (
      <p role="status" aria-busy="true">
        Revisando tu enlace…
      </p>
    );
  }
  return <Formulario token={token} alVencer={() => setVencido(true)} />;
}

export default ContrasenaNuevaPage;
