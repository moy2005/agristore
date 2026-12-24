import { useForm } from 'react-hook-form';
import EncabezadoContenido from '../../../components/admin/EncabezadoContenido.jsx';
import SinGuardar from '../../../components/admin/SinGuardar.jsx';
import Consultado from '../../../components/info/Consultado.jsx';
import CampoTexto from '../../../components/ui/CampoTexto.jsx';
import { useGuardarTexto, useTextos } from '../../../consultas/admin';
import { toast } from '../../../lib/avisos';
import { limpio } from '../../../lib/correo';
import { mensajeDeError } from '../../../lib/formato';

const BotonGuardar = (props) => (
  <button type="submit" form="nosotros" className="boton" {...props}>
    {props['aria-busy'] ? 'Guardando…' : 'Guardar'}
  </button>
);

function Editor({ mision, vision }) {
  const { mutateAsync: guardarMision } = useGuardarTexto('/misiones');
  const { mutateAsync: guardarVision } = useGuardarTexto('/visiones');
  const { register, handleSubmit, reset, formState } = useForm({ defaultValues: { mision: mision?.description ?? '', vision: vision?.description ?? '' } });
  const { errors, isSubmitting, isDirty, dirtyFields } = formState;

  const alGuardar = handleSubmit(async (datos) => {
    try {
      if (dirtyFields.mision) await guardarMision({ _id: mision?._id, ...(!mision && { title: 'Misión' }), description: datos.mision });
      if (dirtyFields.vision) await guardarVision({ _id: vision?._id, ...(!vision && { title: 'Visión' }), description: datos.vision });
      reset(datos);
      toast.success('Textos guardados');
    } catch (error) {
      toast.error(mensajeDeError(error, 'No se guardó. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  return (
    <>
      <SinGuardar activo={isDirty && !isSubmitting} />
      <EncabezadoContenido>
        <BotonGuardar disabled={isSubmitting} aria-busy={isSubmitting || undefined} />
      </EncabezadoContenido>
      <form id="nosotros" onSubmit={alGuardar} noValidate className="editor editor--solo">
        <CampoTexto etiqueta="Misión" filas={5} maxLength={600} ayuda="Qué hace AgriStore y para quién." error={errors.mision?.message} {...register('mision', { setValueAs: limpio, required: 'Escribe la misión' })} />
        <CampoTexto etiqueta="Visión" filas={5} maxLength={600} ayuda="A dónde quiere llegar." error={errors.vision?.message} {...register('vision', { setValueAs: limpio, required: 'Escribe la visión' })} />
      </form>
    </>
  );
}

function NosotrosPage() {
  const misiones = useTextos('/misiones');
  const visiones = useTextos('/visiones');
  if (misiones.data && visiones.data) {
    // La que se muestra es la primera que esté a la vista
    const activa = (lista) => lista.find((t) => t.estado !== false) ?? lista[0];
    return <Editor mision={activa(misiones.data)} vision={activa(visiones.data)} />;
  }
  return (
    <>
      <EncabezadoContenido>
        <BotonGuardar disabled />
      </EncabezadoContenido>
      <Consultado
        consulta={{
          error: misiones.error ?? visiones.error,
          refetch: () => {
            misiones.refetch();
            visiones.refetch();
          },
        }}
      />
    </>
  );
}

export default NosotrosPage;
