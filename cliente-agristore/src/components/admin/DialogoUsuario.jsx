import { useForm } from 'react-hook-form';
import { useCrearUsuario } from '../../consultas/admin';
import { toast } from '../../lib/avisos';
import { validarContrasena } from '../../lib/contrasena';
import { mensajeDeError } from '../../lib/formato';
import { REGLAS_CORREO, REGLAS_TELEFONO, reglasDeNombre } from '../../lib/reglas';
import CampoTexto from '../ui/CampoTexto.jsx';
import Dialogo from '../ui/Dialogo.jsx';
import Seleccion from '../ui/Seleccion.jsx';
import { TIPOS_DE_CUENTA } from './tiposDeCuenta';

function DialogoUsuario({ alCerrar }) {
  const { register, handleSubmit, setError, formState } = useForm({ defaultValues: { role: 'cliente' } });
  const { errors, isSubmitting } = formState;
  const { mutateAsync: crear } = useCrearUsuario();

  const enviar = (cerrar) =>
    handleSubmit(async (datos) => {
      try {
        await crear(datos);
        toast.success(`${datos.realName} ya puede entrar`);
        cerrar();
      } catch (error) {
        if (error.response?.data?.code === 'EMAIL_IN_USE') setError('email', { message: 'Ya hay una cuenta con este correo' }, { shouldFocus: true });
        else setError('root', { message: mensajeDeError(error, 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.') });
      }
    });

  // Los datos son de otra persona: que el navegador no proponga los de quien administra
  const ajeno = { autoComplete: 'off' };
  return (
    <Dialogo titulo="Crear usuario" texto="Le daremos acceso con este correo." fijo={isSubmitting} alCerrar={alCerrar}>
      {(cerrar) => (
        <form onSubmit={enviar(cerrar)} noValidate className="formulario">
          {errors.root && (
            <p className="nota-error ancho" role="alert">
              {errors.root.message}
            </p>
          )}
          <CampoTexto etiqueta="Nombre" {...ajeno} error={errors.realName?.message} {...register('realName', reglasDeNombre('nombre', 'su'))} />
          <CampoTexto etiqueta="Apellido" {...ajeno} error={errors.lastName?.message} {...register('lastName', reglasDeNombre('apellido', 'su'))} />
          <div className="ancho">
            <CampoTexto etiqueta="Correo electrónico" type="email" {...ajeno} error={errors.email?.message} {...register('email', { ...REGLAS_CORREO, required: 'Escribe su correo' })} />
          </div>
          <CampoTexto etiqueta="Teléfono" type="tel" {...ajeno} error={errors.phoneNumber?.message} {...register('phoneNumber', { ...REGLAS_TELEFONO, required: 'Escribe su teléfono' })} />
          <Seleccion etiqueta="Tipo" opciones={TIPOS_DE_CUENTA} {...register('role')} />
          <div className="ancho">
            <CampoTexto
              etiqueta="Contraseña inicial"
              type="password"
              autoComplete="new-password"
              maxLength={100}
              ayuda="Mínimo 8 caracteres, con mayúscula, minúscula, número y símbolo. Pídele que la cambie al entrar."
              error={errors.password?.message}
              {...register('password', { required: 'Elige una contraseña', validate: validarContrasena })}
            />
          </div>
          <div className="dialogo__acciones ancho">
            <button type="button" className="boton-contorno boton-contorno--grande" onClick={cerrar} disabled={isSubmitting}>
              Cancelar
            </button>
            <button type="submit" className="boton" disabled={isSubmitting}>
              {isSubmitting ? 'Creando…' : 'Crear usuario'}
            </button>
          </div>
        </form>
      )}
    </Dialogo>
  );
}

export default DialogoUsuario;
