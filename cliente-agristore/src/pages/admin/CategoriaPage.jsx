import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import Eliminar from '../../components/admin/Eliminar.jsx';
import Encabezado from '../../components/admin/Encabezado.jsx';
import Recorte from '../../components/admin/Recorte.jsx';
import SinGuardar from '../../components/admin/SinGuardar.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import NoEsta from '../../components/info/NoEsta.jsx';
import { Brote } from '../../components/marca/Logo.jsx';
import CampoTexto from '../../components/ui/CampoTexto.jsx';
import Dialogo from '../../components/ui/Dialogo.jsx';
import Interruptor from '../../components/ui/Interruptor.jsx';
import Migas from '../../components/ui/Migas.jsx';
import Seleccion from '../../components/ui/Seleccion.jsx';
import { useEliminarCategoria, useGuardarCategoria } from '../../consultas/admin';
import { useCategorias } from '../../consultas/categorias';
import { toast } from '../../lib/avisos';
import { MAXIMO_EN_INICIO } from '../../lib/categorias';
import Foto from '../../components/ui/Foto.jsx';
import { limpio } from '../../lib/correo';
import { mensajeDeError } from '../../lib/formato';
import { prepararFoto, subirFoto } from '../../lib/imagenes';
import { calcularRecorte, estiloDeRecorte } from '../../lib/recorte';
import '../../estilos/categorias-admin.css';

const LISTA = '/admin/categorias';
const SIN_RED = 'No se guardó. Revisa tu conexión e inténtalo de nuevo.';

const VistaPrevia = ({ nombre, foto, guardada }) => (
  <aside className="vista-previa">
    <h2>Así se verá en la tienda</h2>
    <div className="cuadro-categoria">
      <div>
        {foto && <img src={foto.url} alt="" style={estiloDeRecorte(calcularRecorte(foto))} />}
        {!foto && guardada && <Foto src={guardada} ancho={326} alto={326} className="cuadro-categoria__entera" />}
        {!foto && !guardada && <Brote />}
      </div>
      <b>{nombre.trim() || 'Nombre'}</b>
    </div>
    {!foto && !guardada && <p>Si no subes foto, se usa este cuadro con el brote.</p>}
  </aside>
);

// Una categoría con productos no se elimina sin decir a cuál pasan
function MoverYEliminar({ categoria, otras, alEliminar, alCerrar }) {
  const [destino, setDestino] = useState('');
  const [error, setError] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const { name, productos } = categoria;
  const cuantos = productos === 1 ? '1 producto' : `${productos} productos`;

  const enviar = (cerrar) => async (e) => {
    e.preventDefault();
    if (!destino) {
      setError('Elige una categoría');
      return;
    }
    setOcupado(true);
    try {
      await alEliminar(destino);
      cerrar();
    } catch (fallo) {
      setError(mensajeDeError(fallo, 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.'));
      setOcupado(false);
    }
  };

  return (
    <Dialogo
      titulo={`«${name}» tiene ${cuantos}`}
      texto={otras.length ? 'Elige a dónde pasarlos antes de eliminar la categoría. Los productos no se borran.' : 'Es la única categoría: crea otra a donde pasarlos y vuelve a intentarlo.'}
      fijo={ocupado}
      alCerrar={alCerrar}
    >
      {(cerrar) => (
        <form onSubmit={enviar(cerrar)} noValidate>
          {otras.length > 0 && (
            <Seleccion
              etiqueta={productos === 1 ? 'Mover el producto a' : `Mover los ${cuantos} a`}
              opciones={[['', 'Elige una'], ...otras.map((c) => [c._id, c.name])]}
              value={destino}
              error={error}
              onChange={(e) => {
                setDestino(e.target.value);
                setError(null);
              }}
            />
          )}
          <div className="dialogo__acciones">
            <button type="button" className="boton-contorno boton-contorno--grande" onClick={cerrar} disabled={ocupado}>
              Cancelar
            </button>
            {otras.length > 0 && (
              <button type="submit" className="boton boton--peligro" disabled={ocupado}>
                {ocupado ? 'Moviendo…' : 'Mover y eliminar'}
              </button>
            )}
          </div>
        </form>
      )}
    </Dialogo>
  );
}

const textoDeInicio = ({ categoria, activo, libres }) => {
  if (categoria?.featured && activo) return `Ocupa uno de los ${MAXIMO_EN_INICIO} lugares.${categoria.productos ? '' : ' Aparecerá cuando tenga un producto.'}`;
  if (libres <= 0) return `El inicio ya muestra ${MAXIMO_EN_INICIO}. Apaga otra para agregar esta.`;
  const quedan = libres === 1 ? 'Queda 1 lugar' : `Quedan ${libres} lugares`;
  return `${quedan} de ${MAXIMO_EN_INICIO}.${categoria?.productos ? '' : ' Aparecerá cuando tenga un producto.'}`;
};

function Editor({ categoria, categorias }) {
  const navigate = useNavigate();
  const { mutateAsync: guardar } = useGuardarCategoria(categoria?._id);
  const { mutateAsync: eliminar } = useEliminarCategoria(categoria?._id);
  const [foto, setFoto] = useState(null);
  const [terminado, setTerminado] = useState(false);
  const [moviendo, setMoviendo] = useState(false);
  const { register, control, handleSubmit, setValue, setError, formState } = useForm({
    defaultValues: { name: categoria?.name ?? '', description: categoria?.description ?? '', image: categoria?.image ?? '', featured: categoria?.featured ?? false },
  });
  const { errors, isSubmitting, isDirty } = formState;
  const [name, image, featured] = useWatch({ control, name: ['name', 'image', 'featured'] });
  const libres = MAXIMO_EN_INICIO - categorias.filter((c) => c.featured && c._id !== categoria?._id).length;
  // Si la foto ya se subió y falló lo demás (un nombre repetido), al reintentar no se sube otra vez
  const subida = useRef({ foto: null, url: null });

  useEffect(() => () => foto?.soltar(), [foto?.soltar]); // eslint-disable-line react-hooks/exhaustive-deps -- el encuadre no la suelta

  const alGuardar = handleSubmit(async (datos) => {
    try {
      if (foto && subida.current.foto !== foto) {
        subida.current = { foto, url: await subirFoto(await prepararFoto(foto, calcularRecorte(foto)), 'categorias') };
      }
      await guardar({ ...datos, ...(foto && { image: subida.current.url }) });
      toast.success(categoria ? 'Categoría guardada' : 'Categoría creada');
      setTerminado(true);
      navigate(LISTA);
    } catch (error) {
      if (error.response?.data?.code === 'CATEGORY_EXISTS') setError('name', { message: 'Ya hay una categoría con ese nombre' }, { shouldFocus: true });
      else toast.error(mensajeDeError(error, SIN_RED));
    }
  });

  const alEliminar = async (moverA) => {
    setTerminado(true);
    try {
      await eliminar(moverA);
    } catch (error) {
      setTerminado(false);
      throw error;
    }
    toast.success(`${categoria.name} se eliminó`);
    navigate(LISTA, { replace: true });
  };

  return (
    <>
      <SinGuardar activo={(isDirty || Boolean(foto)) && !isSubmitting && !terminado} />
      <Encabezado titulo={categoria ? 'Editar categoría' : 'Nueva categoría'}>
        <button type="submit" form="categoria" className="boton" disabled={isSubmitting}>
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </button>
      </Encabezado>
      <div className="editor">
        <form id="categoria" onSubmit={alGuardar} noValidate>
          <section className="bloque">
            <h2>Imagen</h2>
            <Recorte
              foto={foto}
              guardada={image}
              alElegir={setFoto}
              alEncuadrar={(cambios) => setFoto((actual) => ({ ...actual, ...cambios }))}
              alQuitar={() => (foto ? setFoto(null) : setValue('image', '', { shouldDirty: true }))}
            />
          </section>
          <section className="bloque">
            <h2>Datos</h2>
            <div className="formulario">
              <CampoTexto
                etiqueta="Nombre"
                maxLength={80}
                error={errors.name?.message}
                {...register('name', { setValueAs: limpio, required: 'Escribe el nombre', minLength: { value: 2, message: 'Escribe al menos 2 letras' } })}
              />
              <CampoTexto etiqueta="Descripción" opcional filas={3} maxLength={1000} error={errors.description?.message} {...register('description', { setValueAs: limpio })} />
            </div>
          </section>
          <section className="bloque">
            <Interruptor activo={featured} alCambiar={(si) => setValue('featured', si, { shouldDirty: true })} disabled={libres <= 0 && !featured}>
              <b>Mostrar en el inicio</b>
              <small>{textoDeInicio({ categoria, activo: featured, libres })}</small>
            </Interruptor>
          </section>
        </form>
        {categoria && categoria.productos === 0 && (
          <Eliminar titulo="Eliminar categoría" texto="Sale de la tienda. No tiene productos." pregunta={`¿Eliminar ${categoria.name}?`} alConfirmar={() => alEliminar()} />
        )}
        {categoria?.productos > 0 && (
          <section className="bloque linea-accion">
            <div>
              <h2>Eliminar categoría</h2>
              <p>Antes eliges a qué categoría pasan sus productos.</p>
            </div>
            <button type="button" className="enlace enlace--peligro" onClick={() => setMoviendo(true)}>
              Eliminar
            </button>
          </section>
        )}
        <VistaPrevia nombre={name} foto={foto} guardada={image} />
      </div>
      {moviendo && <MoverYEliminar categoria={categoria} otras={categorias.filter((c) => c._id !== categoria._id)} alEliminar={alEliminar} alCerrar={() => setMoviendo(false)} />}
    </>
  );
}

function CategoriaPage() {
  const { id } = useParams();
  const { categorias, consulta } = useCategorias();
  const encontrada = categorias.find((c) => c._id === id);
  // Al eliminarla desaparece de la lista antes de salir de la página: se sigue mostrando la que se abrió
  const [abierta, setAbierta] = useState(null);
  if (encontrada && abierta?._id !== id) setAbierta(encontrada);
  const categoria = encontrada ?? (abierta?._id === id ? abierta : undefined);

  if (id && consulta.data && !categoria) {
    return <NoEsta titulo="No encontramos esta categoría" texto="Puede que ya se haya eliminado." a={LISTA} enlace="Ver categorías" />;
  }
  return (
    <>
      <Migas pasos={[['Categorías', LISTA], [id ? (categoria?.name ?? 'Categoría') : 'Nueva']]} />
      {consulta.data ? <Editor key={id ?? 'nueva'} categoria={categoria} categorias={categorias} /> : <Consultado consulta={consulta} />}
    </>
  );
}

export default CategoriaPage;
