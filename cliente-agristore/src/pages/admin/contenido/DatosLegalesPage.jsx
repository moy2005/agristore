import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import EncabezadoContenido from '../../../components/admin/EncabezadoContenido.jsx';
import SinGuardar from '../../../components/admin/SinGuardar.jsx';
import Consultado from '../../../components/info/Consultado.jsx';
import CampoTexto from '../../../components/ui/CampoTexto.jsx';
import { useGuardarTexto, useTextos } from '../../../consultas/admin';
import { toast } from '../../../lib/avisos';
import { CORREO, limpio } from '../../../lib/correo';
import { mensajeDeError } from '../../../lib/formato';
import '../../../estilos/contenido-admin.css';

const RUTA = '/datos-legales';

function Editor({ guardados }) {
  const { mutateAsync: guardar } = useGuardarTexto(RUTA);
  const { nombre = '', domicilio = '', correo = '', telefono = '' } = guardados ?? {};
  const { register, handleSubmit, reset, formState } = useForm({ defaultValues: { nombre, domicilio, correo, telefono } });
  const { errors, isSubmitting, isDirty } = formState;

  const alGuardar = handleSubmit(async (datos) => {
    try {
      await guardar({ _id: guardados?._id, ...datos });
      reset(datos);
      toast.success('Datos legales guardados');
    } catch (error) {
      toast.error(mensajeDeError(error, 'No se guardó. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  return (
    <>
      <SinGuardar activo={isDirty && !isSubmitting} />
      <EncabezadoContenido>
        <button type="submit" form="datos-legales" className="boton" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </button>
      </EncabezadoContenido>
      <div className="datos-legales">
        <form id="datos-legales" onSubmit={alGuardar} noValidate className="politica-campos">
          <CampoTexto
            etiqueta="Persona o empresa responsable"
            ayuda="Como aparece en tu constancia fiscal."
            autoComplete="off"
            maxLength={160}
            error={errors.nombre?.message}
            {...register('nombre', { setValueAs: limpio, required: 'Escribe quién responde por la tienda' })}
          />
          <CampoTexto
            etiqueta="Domicilio"
            ayuda="Calle, número, colonia, código postal, ciudad y estado."
            autoComplete="off"
            maxLength={300}
            error={errors.domicilio?.message}
            {...register('domicilio', { setValueAs: limpio, required: 'Escribe el domicilio' })}
          />
          <CampoTexto
            etiqueta="Correo para asuntos legales y de datos personales"
            type="email"
            autoComplete="off"
            maxLength={254}
            error={errors.correo?.message}
            {...register('correo', { setValueAs: limpio, required: 'Escribe el correo', pattern: CORREO })}
          />
          <CampoTexto
            etiqueta="Teléfono"
            type="tel"
            placeholder="00 0000 0000"
            autoComplete="off"
            maxLength={20}
            error={errors.telefono?.message}
            {...register('telefono', { setValueAs: limpio, required: 'Escribe el teléfono', pattern: { value: /^\+?[\d\s()-]{10,20}$/, message: 'Revisa el teléfono: son 10 dígitos' } })}
          />
        </form>
        <div>
          <h2>{guardados ? 'Dónde aparecen' : 'Faltan para poder vender'}</h2>
          <p>La ley pide decir quién responde por la tienda y dónde encontrarlo antes de recibir un pedido o un dato personal. Estos cuatro datos son públicos y salen en:</p>
          <ul>
            <li>
              <Link to="/terminos">Términos y condiciones</Link>
            </li>
            <li>
              <Link to="/privacidad">Aviso de privacidad</Link>
            </li>
            <li>Crear cuenta, pagar y Contacto, en «Cómo cuidamos tus datos»</li>
          </ul>
        </div>
      </div>
    </>
  );
}

function DatosLegalesPage() {
  const { data, error, refetch } = useTextos(RUTA);
  if (data) return <Editor key={data[0]?._id ?? 'nuevo'} guardados={data[0]} />;
  return (
    <>
      <EncabezadoContenido />
      <Consultado consulta={{ error, refetch }} />
    </>
  );
}

export default DatosLegalesPage;
