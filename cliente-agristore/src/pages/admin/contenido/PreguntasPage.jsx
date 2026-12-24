import { useState } from 'react';
import { useForm } from 'react-hook-form';
import EncabezadoContenido from '../../../components/admin/EncabezadoContenido.jsx';
import RenglonTexto from '../../../components/admin/RenglonTexto.jsx';
import Consultado from '../../../components/info/Consultado.jsx';
import CampoTexto from '../../../components/ui/CampoTexto.jsx';
import Confirmar from '../../../components/ui/Confirmar.jsx';
import Dialogo from '../../../components/ui/Dialogo.jsx';
import { useEliminarTexto, useGuardarTexto, useOrdenarTextos, useTextos } from '../../../consultas/admin';
import { useOrden } from '../../../hooks/useOrden';
import { toast } from '../../../lib/avisos';
import { limpio } from '../../../lib/correo';
import { mensajeDeError } from '../../../lib/formato';
import '../../../estilos/contenido-admin.css';

const RUTA = '/faqs';
const SIN_RED = 'No se guardó. Revisa tu conexión e inténtalo de nuevo.';
const SIN_TEMA = 'Otras';

const temaDe = (p) => p.tema || SIN_TEMA;

// [[tema, preguntas], …] en el orden en que aparece cada tema
const porTema = (preguntas) => {
  const temas = new Map();
  for (const p of preguntas) temas.set(temaDe(p), [...(temas.get(temaDe(p)) ?? []), p]);
  return [...temas];
};

function DialogoPregunta({ pregunta, temas, alEliminar, alCerrar }) {
  const { register, handleSubmit, setError, formState } = useForm({
    defaultValues: { pregunta: pregunta?.pregunta ?? '', respuesta: pregunta?.respuesta ?? '', tema: pregunta?.tema ?? '' },
  });
  const { errors, isSubmitting } = formState;
  const { mutateAsync: guardar } = useGuardarTexto(RUTA);

  const enviar = (cerrar) =>
    handleSubmit(async (datos) => {
      try {
        await guardar({ _id: pregunta?._id, ...datos });
        toast.success('Pregunta guardada');
        cerrar();
      } catch (error) {
        setError('root', { message: mensajeDeError(error, SIN_RED) });
      }
    });

  return (
    <Dialogo titulo={pregunta ? 'Editar pregunta' : 'Nueva pregunta'} fijo={isSubmitting} alCerrar={alCerrar}>
      {(cerrar) => (
        <form onSubmit={enviar(cerrar)} noValidate>
          {errors.root && (
            <p className="nota-error" role="alert">
              {errors.root.message}
            </p>
          )}
          <CampoTexto etiqueta="Pregunta" maxLength={200} error={errors.pregunta?.message} {...register('pregunta', { setValueAs: limpio, required: 'Escribe la pregunta' })} />
          <CampoTexto etiqueta="Respuesta" filas={5} maxLength={2000} error={errors.respuesta?.message} {...register('respuesta', { setValueAs: limpio, required: 'Escribe la respuesta' })} />
          <CampoTexto etiqueta="Tema" opcional list="temas" autoComplete="off" maxLength={60} ayuda="Agrupa las preguntas. Usa uno que ya tengas o escribe otro." {...register('tema', { setValueAs: limpio })} />
          <datalist id="temas">
            {temas.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          {pregunta && (
            <button
              type="button"
              className="enlace enlace--peligro dialogo__eliminar"
              onClick={() => {
                cerrar();
                alEliminar(pregunta);
              }}
            >
              Eliminar esta pregunta
            </button>
          )}
          <div className="dialogo__acciones">
            <button type="button" className="boton-contorno boton-contorno--grande" onClick={cerrar} disabled={isSubmitting}>
              Cancelar
            </button>
            <button type="submit" className="boton" disabled={isSubmitting}>
              {isSubmitting ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      )}
    </Dialogo>
  );
}

function Tema({ tema, preguntas, alOrdenar, alEditar }) {
  const { ordenados, lista, asa, arrastrando, dicho } = useOrden(preguntas, (p) => p._id, alOrdenar);
  return (
    <section className="tema">
      <h2>{tema}</h2>
      <ul className="lista-textos" ref={lista}>
        {ordenados.map((p) => (
          <RenglonTexto key={p._id} ruta={RUTA} texto={p} titulo={p.pregunta} detalle={p.respuesta} asa={asa} arrastrando={arrastrando === p._id}>
            <button type="button" className="fila__enlace" onClick={() => alEditar(p)}>
              {p.pregunta}
            </button>
          </RenglonTexto>
        ))}
      </ul>
      <span className="solo-lectores" aria-live="polite">
        {dicho}
      </span>
    </section>
  );
}

function PreguntasPage() {
  const { data, error, refetch } = useTextos(RUTA);
  const { mutateAsync: ordenar } = useOrdenarTextos(RUTA);
  const { mutateAsync: eliminar } = useEliminarTexto(RUTA);
  const [editando, setEditando] = useState(null); // la pregunta, o «nueva»
  const [eliminando, setEliminando] = useState(null);
  const temas = porTema(data ?? []);

  // Se ordena dentro de un tema, pero el lugar es de toda la lista
  const alOrdenar = (tema) => (ids) =>
    ordenar(temas.flatMap(([otro, suyas]) => (otro === tema ? ids : suyas.map((p) => p._id)))).catch((fallo) => {
      toast.error(mensajeDeError(fallo, SIN_RED));
      throw fallo;
    });

  return (
    <>
      <EncabezadoContenido>
        <button type="button" className="boton" onClick={() => setEditando('nueva')}>
          Nueva pregunta
        </button>
      </EncabezadoContenido>
      <Consultado consulta={{ data, error, refetch }} vacio="Todavía no hay preguntas. Agrega las que más te hacen tus clientes.">
        {() => temas.map(([tema, preguntas]) => <Tema key={tema} tema={tema} preguntas={preguntas} alOrdenar={alOrdenar(tema)} alEditar={setEditando} />)}
      </Consultado>
      {editando && (
        <DialogoPregunta
          pregunta={editando === 'nueva' ? null : editando}
          temas={temas.map(([t]) => t).filter((t) => t !== SIN_TEMA)}
          alEliminar={setEliminando}
          alCerrar={() => setEditando(null)}
        />
      )}
      {eliminando && (
        <Confirmar
          titulo="¿Eliminar esta pregunta?"
          texto={`«${eliminando.pregunta}» No se puede recuperar. Si solo quieres ocultarla, apágala en la lista.`}
          si="Eliminar"
          haciendo="Eliminando…"
          peligro
          alCerrar={() => setEliminando(null)}
          alConfirmar={async () => {
            await eliminar(eliminando._id);
            toast.success('La pregunta se eliminó');
          }}
        />
      )}
    </>
  );
}

export default PreguntasPage;
