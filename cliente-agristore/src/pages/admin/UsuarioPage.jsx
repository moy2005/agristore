import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import Eliminar from '../../components/admin/Eliminar.jsx';
import Encabezado from '../../components/admin/Encabezado.jsx';
import SinGuardar from '../../components/admin/SinGuardar.jsx';
import { TIPOS_DE_CUENTA } from '../../components/admin/tiposDeCuenta';
import Consultado from '../../components/info/Consultado.jsx';
import NoEsta from '../../components/info/NoEsta.jsx';
import CampoTexto from '../../components/ui/CampoTexto.jsx';
import Migas from '../../components/ui/Migas.jsx';
import Seleccion from '../../components/ui/Seleccion.jsx';
import { useEliminarUsuario, useGuardarUsuario, useUsuario } from '../../consultas/admin';
import { useAuth } from '../../context/AuthContext';
import { useVolver } from '../../hooks/useVolver';
import { toast } from '../../lib/avisos';
import { mensajeDeError } from '../../lib/formato';
import { REGLAS_CORREO, REGLAS_TELEFONO, reglasDeNombre } from '../../lib/reglas';
import { formatoMes } from '../../lib/tiempo';

function Editor({ usuario, volver }) {
  const navigate = useNavigate();
  const { mutateAsync: guardar } = useGuardarUsuario(usuario._id);
  const { mutateAsync: eliminar } = useEliminarUsuario(usuario._id);
  const [terminado, setTerminado] = useState(false);
  const { realName, lastName, email, phoneNumber, role } = usuario;
  const { register, control, handleSubmit, setError, reset, formState } = useForm({ defaultValues: { realName, lastName, email, phoneNumber: phoneNumber ?? '', role } });
  const { errors, isSubmitting, isDirty } = formState;
  const tipo = useWatch({ control, name: 'role' });
  const nombre = `${realName} ${lastName}`;

  const alGuardar = handleSubmit(async (datos) => {
    try {
      await guardar(datos);
      reset(datos);
      toast.success('Cuenta guardada');
    } catch (error) {
      if (error.response?.data?.code === 'EMAIL_IN_USE') setError('email', { message: 'Ya hay una cuenta con este correo' }, { shouldFocus: true });
      else toast.error(mensajeDeError(error, 'No se guardó. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  return (
    <>
      <SinGuardar activo={isDirty && !isSubmitting && !terminado} />
      <Encabezado titulo={nombre} nota={`${role === 'admin' ? 'Administrador' : 'Cliente'} desde ${formatoMes(usuario.createdAt)}`}>
        <button type="submit" form="usuario" className="boton" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </button>
      </Encabezado>
      <div className="editor editor--solo">
        <form id="usuario" onSubmit={alGuardar} noValidate>
          <div className="formulario">
            <CampoTexto etiqueta="Nombre" autoComplete="off" error={errors.realName?.message} {...register('realName', reglasDeNombre('nombre', 'su'))} />
            <CampoTexto etiqueta="Apellido" autoComplete="off" error={errors.lastName?.message} {...register('lastName', reglasDeNombre('apellido', 'su'))} />
            <div className="ancho">
              <CampoTexto etiqueta="Correo electrónico" type="email" autoComplete="off" error={errors.email?.message} {...register('email', { ...REGLAS_CORREO, required: 'Escribe su correo' })} />
            </div>
            <CampoTexto
              etiqueta="Teléfono"
              type="tel"
              autoComplete="off"
              error={errors.phoneNumber?.message}
              {...register('phoneNumber', { ...REGLAS_TELEFONO, required: phoneNumber ? 'Escribe su teléfono' : false })}
            />
            <Seleccion etiqueta="Tipo" opciones={TIPOS_DE_CUENTA} {...register('role')} />
          </div>
          <p className="nota">
            Un administrador puede cambiar todo en la tienda, pero no puede comprar.
            {tipo !== role && ' Al guardar se cierran sus sesiones: tendrá que volver a entrar.'}
          </p>
        </form>
        <Eliminar
          titulo="Eliminar cuenta"
          texto="Ya no podrá entrar. Sus pedidos se conservan y sus equipos quedan sin dueño."
          pregunta={`¿Eliminar la cuenta de ${nombre}?`}
          alConfirmar={async () => {
            setTerminado(true);
            try {
              await eliminar();
            } catch (error) {
              setTerminado(false);
              throw error;
            }
            toast.success(`La cuenta de ${nombre} se eliminó`);
            navigate(volver, { replace: true });
          }}
        />
      </div>
    </>
  );
}

function UsuarioPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const volver = useVolver('/admin/usuarios');
  const { data: usuario, error, refetch } = useUsuario(id);

  if (id === user.id) return <Navigate to="/admin/datos" replace />;
  if (!usuario && [400, 404].includes(error?.response?.status)) {
    return <NoEsta titulo="No encontramos esta cuenta" texto="Puede que ya se haya eliminado." a={volver} enlace="Ver usuarios" />;
  }
  return (
    <>
      <Migas pasos={[['Usuarios', volver], [usuario ? `${usuario.realName} ${usuario.lastName}` : 'Cuenta']]} />
      {usuario ? <Editor key={id} usuario={usuario} volver={volver} /> : <Consultado consulta={{ error, refetch }} />}
    </>
  );
}

export default UsuarioPage;
