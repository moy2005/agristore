import { useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import Eliminar from '../../components/admin/Eliminar.jsx';
import Encabezado from '../../components/admin/Encabezado.jsx';
import Fotos from '../../components/admin/Fotos.jsx';
import SinGuardar from '../../components/admin/SinGuardar.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import NoEsta from '../../components/info/NoEsta.jsx';
import CampoTexto from '../../components/ui/CampoTexto.jsx';
import Icono from '../../components/ui/Icono.jsx';
import Interruptor from '../../components/ui/Interruptor.jsx';
import Migas from '../../components/ui/Migas.jsx';
import Seleccion from '../../components/ui/Seleccion.jsx';
import { useEliminarProducto, useGuardarProducto, useProductoParaEditar } from '../../consultas/admin';
import { useCategorias } from '../../consultas/categorias';
import { useVolver } from '../../hooks/useVolver';
import { toast } from '../../lib/avisos';
import { limpio } from '../../lib/correo';
import { formatoPrecio, mensajeDeError } from '../../lib/formato';
import { diaDe, finDelDia, leerPrecio, rebaja } from '../../lib/precios';
import Foto from '../../components/ui/Foto.jsx';
import '../../estilos/producto.css';

const MAXIMO_DATOS = 15;
const POCAS = 5;
const diaLargo = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' });

const valoresDe = (p) => ({
  images: p?.images ?? [],
  name: p?.name ?? '',
  description: p?.description ?? '',
  category: p?.category?._id ?? '',
  stock: p ? String(p.stock) : '',
  price: p ? formatoPrecio(p.price) : '',
  offerPrice: p?.offer ? formatoPrecio(p.offer.price) : '',
  offerEnd: p?.offer ? diaDe(p.offer.endsAt) : '',
  ficha: p?.ficha?.map(({ etiqueta, valor }) => ({ etiqueta, valor })) ?? [],
  featured: p?.featured ?? false,
});

const paraGuardar = ({ price, stock, offerPrice, offerEnd, ficha, ...datos }) => ({
  ...datos,
  price: leerPrecio(price),
  stock: Number(stock),
  offer: offerPrice ? { price: leerPrecio(offerPrice), endsAt: finDelDia(offerEnd) } : null,
  ficha: ficha.filter((f) => f.etiqueta || f.valor),
});

function VistaPrevia({ control }) {
  const { images, name, price, offerPrice, offerEnd, stock } = useWatch({ control });
  const normal = leerPrecio(price);
  const deOferta = leerPrecio(offerPrice);
  const oferta = deOferta < normal && offerEnd ? { price: deOferta } : null;
  const quedan = Number(stock);
  return (
    <aside className="vista-previa">
      <h2>Así se verá en el catálogo</h2>
      <div className="tarjeta">
        <div className="tarjeta__foto">{images[0] && <Foto src={images[0]} ancho={900} sizes="320px" />}</div>
        <h3>{name.trim() || 'Nombre del producto'}</h3>
        {stock !== '' && quedan > 0 && quedan <= POCAS && <p className="tarjeta__pocas">{quedan === 1 ? 'Queda 1' : `Quedan ${quedan}`}</p>}
        {oferta && (
          <p className="tarjeta__oferta">
            <s>{formatoPrecio(normal)}</s> <b>−{rebaja({ price: normal, offer: oferta })} %</b>
          </p>
        )}
        <div className="tarjeta__compra">
          <span className="precio">{formatoPrecio(oferta ? deOferta : normal || 0)}</span>
          <span className="boton-contorno">{stock !== '' && quedan === 0 ? 'Agotado' : 'Agregar'}</span>
        </div>
      </div>
      {oferta && (
        <p>
          En oferta hasta el {diaLargo.format(new Date(finDelDia(offerEnd)))}, antes {formatoPrecio(normal)}.
        </p>
      )}
    </aside>
  );
}

function Ficha({ control, register, errors }) {
  const { fields, append, remove } = useFieldArray({ control, name: 'ficha' });
  return (
    <section className="bloque">
      <h2>Ficha técnica</h2>
      {fields.map((campo, i) => {
        const error = errors.ficha?.[i];
        const completo = (otro) => (valor, todo) => Boolean(valor) || !todo.ficha[i]?.[otro] || 'Completa los dos lados o quita el renglón';
        return (
          <div className="ficha-fila" key={campo.id}>
            <input
              className="campo"
              aria-label={`Dato ${i + 1}`}
              placeholder="Material"
              maxLength={40}
              aria-invalid={Boolean(error?.etiqueta)}
              {...register(`ficha.${i}.etiqueta`, { setValueAs: limpio, validate: completo('valor') })}
            />
            <input
              className="campo"
              aria-label={`Valor del dato ${i + 1}`}
              placeholder="Acero al carbono"
              maxLength={200}
              aria-invalid={Boolean(error?.valor)}
              {...register(`ficha.${i}.valor`, { setValueAs: limpio, validate: completo('etiqueta') })}
            />
            <button type="button" className="icono-boton" aria-label={`Quitar el dato ${i + 1}`} onClick={() => remove(i)}>
              <Icono nombre="cerrar" tamano={20} />
            </button>
            {error && (
              <p className="error-campo" role="alert">
                {(error.etiqueta ?? error.valor).message}
              </p>
            )}
          </div>
        );
      })}
      {fields.length < MAXIMO_DATOS && (
        <button type="button" className="boton-contorno" onClick={() => append({ etiqueta: '', valor: '' })}>
          Agregar dato
        </button>
      )}
    </section>
  );
}

function Editor({ producto, volver }) {
  const navigate = useNavigate();
  const { categorias } = useCategorias();
  const { mutateAsync: guardar } = useGuardarProducto(producto?._id);
  const { mutateAsync: eliminar } = useEliminarProducto(producto?._id);
  const [subiendo, setSubiendo] = useState(false);
  const [terminado, setTerminado] = useState(false);
  const { register, control, handleSubmit, getValues, setValue, trigger, formState } = useForm({ defaultValues: valoresDe(producto) });
  const { errors, isSubmitting, isDirty, isSubmitted } = formState;
  const [images, featured, price] = useWatch({ control, name: ['images', 'featured', 'price'] });
  const normal = leerPrecio(price);

  const alGuardar = handleSubmit(async (datos) => {
    try {
      await guardar(paraGuardar(datos));
      toast.success(producto ? 'Producto guardado' : `${datos.name} ya está en el catálogo`);
      setTerminado(true);
      navigate(volver);
    } catch (error) {
      toast.error(mensajeDeError(error, 'No se guardó. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  // Al salir del campo se escribe como precio: «3490» queda «$3,490»
  const campoDePrecio = (nombre, reglas) =>
    register(nombre, {
      ...reglas,
      onBlur: (e) => {
        const n = leerPrecio(e.target.value);
        if (!Number.isNaN(n)) setValue(nombre, formatoPrecio(n));
      },
      // La oferta se compara con el precio: si ya se intentó guardar, se revisan juntos
      onChange: () => isSubmitted && trigger(['price', 'offerPrice', 'offerEnd']),
    });
  const esPrecio = (v) => leerPrecio(v) > 0 || 'Escribe un precio, por ejemplo 389.50';

  return (
    <>
      <SinGuardar activo={isDirty && !isSubmitting && !terminado} />
      <Encabezado titulo={producto ? 'Editar producto' : 'Nuevo producto'}>
        <button type="submit" form="producto" className="boton" disabled={isSubmitting || subiendo}>
          {isSubmitting ? 'Guardando…' : 'Guardar'}
        </button>
      </Encabezado>
      <div className="editor">
        <form id="producto" onSubmit={alGuardar} noValidate>
          <section className="bloque">
            <h2>Fotos</h2>
            <Fotos fotos={images} alCambiar={(cambio) => setValue('images', cambio(getValues('images')), { shouldDirty: true })} alSubir={setSubiendo} />
          </section>
          <section className="bloque">
            <h2>Datos</h2>
            <div className="formulario">
              <CampoTexto
                etiqueta="Nombre"
                maxLength={120}
                error={errors.name?.message}
                {...register('name', { setValueAs: limpio, required: 'Escribe el nombre', minLength: { value: 2, message: 'Escribe al menos 2 letras' } })}
              />
              <CampoTexto
                etiqueta="Descripción"
                filas={4}
                maxLength={5000}
                error={errors.description?.message}
                {...register('description', { setValueAs: (v) => v.trim(), required: 'Escribe la descripción', minLength: { value: 2, message: 'Escribe un poco más' } })}
              />
              <Seleccion
                etiqueta="Categoría"
                error={errors.category?.message}
                opciones={[['', 'Elige una'], ...categorias.map((c) => [c._id, c.name])]}
                // La lista puede llegar después que el producto: con otra clave se vuelve a marcar la suya
                key={categorias.length}
                {...register('category', { required: 'Elige una categoría' })}
              />
              <CampoTexto
                etiqueta="Existencias"
                inputMode="numeric"
                maxLength={7}
                error={errors.stock?.message}
                {...register('stock', { setValueAs: limpio, required: 'Escribe cuántas hay', pattern: { value: /^\d{1,6}$/, message: 'Escribe un número entero' } })}
              />
            </div>
          </section>
          <section className="bloque">
            <h2>Precio</h2>
            <div className="formulario formulario--precio">
              <CampoTexto etiqueta="Precio" inputMode="decimal" error={errors.price?.message} {...campoDePrecio('price', { required: 'Escribe el precio', validate: esPrecio })} />
              <CampoTexto
                etiqueta="Precio de oferta"
                inputMode="decimal"
                error={errors.offerPrice?.message}
                {...campoDePrecio('offerPrice', {
                  validate: (v, todo) => {
                    if (!v) return !todo.offerEnd || 'Falta el precio de oferta';
                    if (!(leerPrecio(v) > 0)) return esPrecio(v);
                    return leerPrecio(v) < leerPrecio(todo.price) || 'Debe ser menor que el precio';
                  },
                })}
              />
              <CampoTexto
                etiqueta="Termina el"
                type="date"
                min={diaDe(Date.now())}
                error={errors.offerEnd?.message}
                {...register('offerEnd', {
                  validate: (v, todo) => {
                    if (!v) return !todo.offerPrice || 'Elige hasta qué día vale';
                    return v >= diaDe(Date.now()) || 'Elige un día que no haya pasado';
                  },
                })}
              />
            </div>
            <p className="nota">
              {normal > 0 ? `Al terminar la fecha vuelve solo a ${formatoPrecio(normal)}. ` : ''}Si no hay oferta, deja vacíos los dos últimos.
            </p>
          </section>
          <Ficha control={control} register={register} errors={errors} />
          <section className="bloque">
            <Interruptor activo={featured} alCambiar={(si) => setValue('featured', si, { shouldDirty: true })}>
              <b>Destacar en el inicio</b>
              <small>El inicio muestra cuatro productos destacados, del más barato al más caro.</small>
            </Interruptor>
          </section>
        </form>
        {producto && (
          <Eliminar
            titulo="Eliminar producto"
            texto="Sale del catálogo. Los pedidos ya hechos lo conservan."
            pregunta={`¿Eliminar ${producto.name}?`}
            alConfirmar={async () => {
              setTerminado(true); // sin esto preguntaría por los cambios sin guardar
              try {
                await eliminar();
              } catch (error) {
                setTerminado(false);
                throw error;
              }
              toast.success(`${producto.name} salió del catálogo`);
              navigate(volver, { replace: true });
            }}
          />
        )}
        <VistaPrevia control={control} />
      </div>
    </>
  );
}

function ProductoPage() {
  const { id } = useParams();
  const volver = useVolver('/admin/productos');
  const { data: producto, error, refetch } = useProductoParaEditar(id);

  if (id && !producto && [400, 404].includes(error?.response?.status)) {
    return <NoEsta titulo="No encontramos este producto" texto="Puede que ya se haya eliminado." a={volver} enlace="Ver productos" />;
  }
  return (
    <>
      <Migas pasos={[['Productos', volver], [id ? (producto?.name ?? 'Producto') : 'Nuevo']]} />
      {id && !producto ? <Consultado consulta={{ error, refetch }} /> : <Editor key={id ?? 'nuevo'} producto={producto} volver={volver} />}
    </>
  );
}

export default ProductoPage;
