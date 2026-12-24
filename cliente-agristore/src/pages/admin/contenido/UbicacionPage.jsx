import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import EncabezadoContenido from '../../../components/admin/EncabezadoContenido.jsx';
import Eliminar from '../../../components/admin/Eliminar.jsx';
import MapaElegir from '../../../components/admin/MapaElegir.jsx';
import SinGuardar from '../../../components/admin/SinGuardar.jsx';
import Consultado from '../../../components/info/Consultado.jsx';
import CampoTexto from '../../../components/ui/CampoTexto.jsx';
import { useEliminarTexto, useGuardarTexto, useTextos } from '../../../consultas/admin';
import { toast } from '../../../lib/avisos';
import { limpio } from '../../../lib/correo';
import { mensajeDeError } from '../../../lib/formato';
import '../../../estilos/contenido-admin.css';

const RUTA = '/ubicaciones';
const VACIA = { direccion: '', ciudad: '', horario: '', telefono: '', punto: null };

const valoresDe = (u) =>
  u ? { direccion: u.direccion, ciudad: u.ciudad, horario: u.horario ?? '', telefono: u.telefono ?? '', punto: { latitud: u.latitud, longitud: u.longitud } } : VACIA;

function Editor({ ubicacion }) {
  const { mutateAsync: guardar } = useGuardarTexto(RUTA);
  const { mutateAsync: eliminar } = useEliminarTexto(RUTA);
  const { register, control, handleSubmit, reset, setValue, formState } = useForm({ defaultValues: valoresDe(ubicacion) });
  const { errors, isSubmitting, isDirty } = formState;
  const punto = useWatch({ control, name: 'punto' });
  register('punto', { validate: (p) => Boolean(p) || 'Señala en el mapa la entrada de tu tienda' });

  const alGuardar = handleSubmit(async ({ punto: lugar, ...datos }) => {
    try {
      await guardar({ _id: ubicacion?._id, ...datos, ...lugar });
      reset({ ...datos, punto: lugar });
      toast.success('Ubicación guardada');
    } catch (error) {
      toast.error(mensajeDeError(error, 'No se guardó. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  return (
    <>
      <SinGuardar activo={isDirty && !isSubmitting} />
      <EncabezadoContenido>
        <button type="submit" form="ubicacion" className="boton" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </button>
      </EncabezadoContenido>
      <div className="lugar">
        <form id="ubicacion" onSubmit={alGuardar} noValidate className="politica-campos">
          <CampoTexto
            etiqueta="Dirección"
            placeholder="Calle y número, colonia"
            autoComplete="off"
            maxLength={200}
            error={errors.direccion?.message}
            {...register('direccion', { setValueAs: limpio, required: 'Escribe la dirección' })}
          />
          <CampoTexto
            etiqueta="Ciudad, estado y código postal"
            autoComplete="off"
            maxLength={160}
            error={errors.ciudad?.message}
            {...register('ciudad', { setValueAs: limpio, required: 'Escribe la ciudad, el estado y el código postal' })}
          />
          <CampoTexto etiqueta="Horario" opcional placeholder="Lunes a viernes, 9:00 a 18:00" autoComplete="off" maxLength={300} {...register('horario', { setValueAs: limpio })} />
          <CampoTexto
            etiqueta="Teléfono"
            opcional
            type="tel"
            placeholder="00 0000 0000"
            autoComplete="off"
            error={errors.telefono?.message}
            {...register('telefono', { setValueAs: limpio, pattern: { value: /^\+?[\d\s()-]{10,20}$/, message: 'Revisa el teléfono: son 10 dígitos' } })}
          />
        </form>
        <div className="lugar__mapa">
          <MapaElegir punto={punto} alMover={(p) => setValue('punto', p, { shouldDirty: true, shouldValidate: true })} />
          {errors.punto && (
            <p className="nota-error" role="alert">
              {errors.punto.message}
            </p>
          )}
        </div>
        {ubicacion && (
          <Eliminar
            titulo="Quitar la ubicación"
            texto="La página Ubicación dirá que la tienda solo vende en línea."
            pregunta="¿Quitar la ubicación?"
            alConfirmar={async () => {
              await eliminar(ubicacion._id);
              toast.success('La ubicación se quitó');
            }}
          />
        )}
      </div>
    </>
  );
}

function UbicacionPage() {
  const { data, error, refetch } = useTextos(RUTA);
  const [vez, setVez] = useState(0);
  const [habia, setHabia] = useState(false);
  // Al quitarla se empieza de nuevo, con el formulario y el mapa vacíos
  if (data && habia !== data.length > 0) {
    setHabia(data.length > 0);
    if (habia) setVez(vez + 1);
  }
  if (data) return <Editor key={vez} ubicacion={data[0]} />;
  return (
    <>
      <EncabezadoContenido />
      <Consultado consulta={{ error, refetch }} />
    </>
  );
}

export default UbicacionPage;
