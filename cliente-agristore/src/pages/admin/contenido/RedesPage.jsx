import { useState } from 'react';
import { useForm } from 'react-hook-form';
import EncabezadoContenido from '../../../components/admin/EncabezadoContenido.jsx';
import Consultado from '../../../components/info/Consultado.jsx';
import CampoTexto from '../../../components/ui/CampoTexto.jsx';
import Confirmar from '../../../components/ui/Confirmar.jsx';
import Dialogo from '../../../components/ui/Dialogo.jsx';
import { useEliminarTexto, useGuardarTexto, useTextos } from '../../../consultas/admin';
import { toast } from '../../../lib/avisos';
import { limpio } from '../../../lib/correo';
import { mensajeDeError } from '../../../lib/formato';
import '../../../estilos/contenido-admin.css';

const RUTA = '/redes-sociales';

// «facebook.com/agristore» también vale: se completa con https://
const conProtocolo = (texto) => {
  const t = texto.trim();
  return !t || /^https?:\/\//i.test(t) ? t : `https://${t}`;
};
const esEnlace = (texto) => {
  try {
    return new URL(texto).hostname.includes('.');
  } catch {
    return false;
  }
};

function DialogoRed({ red, alEliminar, alCerrar }) {
  const { register, handleSubmit, setError, formState } = useForm({ defaultValues: { plataforma: red?.plataforma ?? '', enlace: red?.enlace ?? '' } });
  const { errors, isSubmitting } = formState;
  const { mutateAsync: guardar } = useGuardarTexto(RUTA);

  const enviar = (cerrar) =>
    handleSubmit(async (datos) => {
      try {
        await guardar({ _id: red?._id, ...datos });
        toast.success('Red guardada');
        cerrar();
      } catch (error) {
        setError('enlace', { message: mensajeDeError(error, 'No se guardó. Revisa tu conexión e inténtalo de nuevo.') });
      }
    });

  return (
    <Dialogo titulo={red ? 'Editar red' : 'Agregar red'} fijo={isSubmitting} alCerrar={alCerrar}>
      {(cerrar) => (
        <form onSubmit={enviar(cerrar)} noValidate>
          <CampoTexto etiqueta="Red" placeholder="Facebook" autoComplete="off" maxLength={40} error={errors.plataforma?.message} {...register('plataforma', { setValueAs: limpio, required: 'Escribe cuál es' })} />
          <CampoTexto
            etiqueta="Enlace a tu página"
            inputMode="url"
            placeholder="https://facebook.com/agristore"
            autoComplete="off"
            autoCapitalize="none"
            maxLength={300}
            error={errors.enlace?.message}
            {...register('enlace', { setValueAs: conProtocolo, required: 'Pega el enlace', validate: (v) => esEnlace(v) || 'Pega el enlace completo, como aparece en el navegador' })}
          />
          {red && (
            <button
              type="button"
              className="enlace enlace--peligro dialogo__eliminar"
              onClick={() => {
                cerrar();
                alEliminar(red);
              }}
            >
              Eliminar esta red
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

function RedesPage() {
  const { data, error, refetch } = useTextos(RUTA);
  const { mutateAsync: eliminar } = useEliminarTexto(RUTA);
  const [editando, setEditando] = useState(null);
  const [eliminando, setEliminando] = useState(null);

  return (
    <>
      <EncabezadoContenido>
        <button type="button" className="boton" onClick={() => setEditando('nueva')}>
          Agregar red
        </button>
      </EncabezadoContenido>
      <Consultado consulta={{ data, error, refetch }} vacio="Todavía no hay redes. Las que agregues salen en la página Contacto.">
        {(redes) => (
          <ul className="lista-textos">
            {redes.map((r) => (
              <li key={r._id} className="fila renglon-texto renglon-texto--simple">
                <div>
                  <button type="button" className="fila__enlace" onClick={() => setEditando(r)}>
                    {r.plataforma}
                  </button>
                  <p>{r.enlace}</p>
                </div>
                <span className="enlace" aria-hidden="true">
                  Editar
                </span>
              </li>
            ))}
          </ul>
        )}
      </Consultado>
      {editando && <DialogoRed red={editando === 'nueva' ? null : editando} alEliminar={setEliminando} alCerrar={() => setEditando(null)} />}
      {eliminando && (
        <Confirmar
          titulo={`¿Eliminar ${eliminando.plataforma}?`}
          texto="El enlace sale de la página Contacto."
          si="Eliminar"
          haciendo="Eliminando…"
          peligro
          alCerrar={() => setEliminando(null)}
          alConfirmar={async () => {
            await eliminar(eliminando._id);
            toast.success(`${eliminando.plataforma} se eliminó`);
          }}
        />
      )}
    </>
  );
}

export default RedesPage;
