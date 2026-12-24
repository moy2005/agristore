import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import Eliminar from '../../../components/admin/Eliminar.jsx';
import Encabezado from '../../../components/admin/Encabezado.jsx';
import SinGuardar from '../../../components/admin/SinGuardar.jsx';
import Consultado from '../../../components/info/Consultado.jsx';
import NoEsta from '../../../components/info/NoEsta.jsx';
import TextoConFormato from '../../../components/info/TextoConFormato.jsx';
import CampoTexto from '../../../components/ui/CampoTexto.jsx';
import Migas from '../../../components/ui/Migas.jsx';
import { useEliminarTexto, useGuardarTexto, useTextos } from '../../../consultas/admin';
import { toast } from '../../../lib/avisos';
import { limpio } from '../../../lib/correo';
import { mensajeDeError } from '../../../lib/formato';
import '../../../estilos/contenido-admin.css';

const RUTA = '/politicas';
const LISTA = '/admin/contenido/politicas';

function Editor({ politica }) {
  const navigate = useNavigate();
  const { mutateAsync: guardar } = useGuardarTexto(RUTA);
  const { mutateAsync: eliminar } = useEliminarTexto(RUTA);
  const [terminado, setTerminado] = useState(false);
  const { register, control, handleSubmit, formState } = useForm({
    defaultValues: { title: politica?.title ?? '', resumen: politica?.resumen ?? '', description: politica?.description ?? '' },
  });
  const { errors, isSubmitting, isDirty } = formState;
  const { title, resumen, description } = useWatch({ control });

  const alGuardar = handleSubmit(async (datos) => {
    try {
      await guardar({ _id: politica?._id, ...datos });
      toast.success('Política guardada');
      setTerminado(true);
      navigate(LISTA);
    } catch (error) {
      toast.error(mensajeDeError(error, 'No se guardó. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  return (
    <>
      <SinGuardar activo={isDirty && !isSubmitting && !terminado} />
      <Encabezado titulo={politica ? 'Editar política' : 'Nueva política'}>
        <button type="submit" form="politica" className="boton" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </button>
      </Encabezado>
      <div className="editor editor--mitades">
        <form id="politica" onSubmit={alGuardar} noValidate className="politica-campos">
          <CampoTexto etiqueta="Título" maxLength={120} error={errors.title?.message} {...register('title', { setValueAs: limpio, required: 'Escribe el título' })} />
          <CampoTexto etiqueta="Versión corta" opcional filas={2} maxLength={300} ayuda="Lo primero que se lee, en una o dos frases." {...register('resumen', { setValueAs: limpio })} />
          <CampoTexto
            etiqueta="Texto completo"
            filas={16}
            maxLength={20000}
            ayuda="Deja un renglón vacío entre párrafos. Empieza con «## » para un subtítulo y con «- » para una lista."
            error={errors.description?.message}
            {...register('description', { setValueAs: limpio, required: 'Escribe el texto' })}
          />
        </form>
        {politica && (
          <Eliminar
            titulo="Eliminar política"
            texto="Sale de la tienda. Si solo quieres ocultarla, apágala en la lista."
            pregunta={`¿Eliminar «${politica.title}»?`}
            alConfirmar={async () => {
              setTerminado(true);
              try {
                await eliminar(politica._id);
              } catch (error) {
                setTerminado(false);
                throw error;
              }
              toast.success('La política se eliminó');
              navigate(LISTA, { replace: true });
            }}
          />
        )}
        <aside className="vista-previa politica-previa">
          <h2>Así se leerá en la tienda</h2>
          <article>
            <h3>{title.trim() || 'Título'}</h3>
            {resumen.trim() && <p className="politica-previa__resumen">{resumen}</p>}
            <TextoConFormato>{description}</TextoConFormato>
          </article>
        </aside>
      </div>
    </>
  );
}

function PoliticaPage() {
  const { id } = useParams();
  const { data, error, refetch } = useTextos(RUTA);
  const encontrada = data?.find((p) => p._id === id);
  // Al eliminarla desaparece de la lista antes de salir de la página
  const [abierta, setAbierta] = useState(null);
  if (encontrada && abierta?._id !== id) setAbierta(encontrada);
  const politica = encontrada ?? (abierta?._id === id ? abierta : undefined);

  if (id && data && !politica) return <NoEsta titulo="No encontramos esta política" texto="Puede que ya se haya eliminado." a={LISTA} enlace="Ver políticas" />;
  return (
    <>
      <Migas pasos={[['Políticas', LISTA], [id ? (politica?.title ?? 'Política') : 'Nueva']]} />
      {id && !politica ? <Consultado consulta={{ error, refetch }} /> : <Editor key={id ?? 'nueva'} politica={politica} />}
    </>
  );
}

export default PoliticaPage;
