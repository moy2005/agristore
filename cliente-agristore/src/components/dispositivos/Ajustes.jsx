import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useGenerarClave, useQuitarDispositivo, useRenombrar } from '../../consultas/dispositivos';
import { toast } from '../../lib/avisos';
import { mensajeDeError } from '../../lib/formato';
import { REGLAS_NOMBRE_DE_EQUIPO } from '../../lib/reglas';
import CampoTexto from '../ui/CampoTexto.jsx';
import Confirmar from '../ui/Confirmar.jsx';
import Dialogo from '../ui/Dialogo.jsx';
import DialogoClave from './DialogoClave.jsx';

function DialogoNombre({ dispositivo, alCerrar }) {
  const { register, handleSubmit, setError, formState } = useForm({ defaultValues: { name: dispositivo.name } });
  const { errors, isSubmitting } = formState;
  const { mutateAsync: renombrar } = useRenombrar(dispositivo._id);

  const enviar = (cerrar) =>
    handleSubmit(async ({ name }) => {
      try {
        await renombrar(name);
        cerrar();
      } catch (error) {
        setError('name', { message: mensajeDeError(error, 'No pudimos conectar. Inténtalo de nuevo.') });
      }
    });

  return (
    <Dialogo titulo="Cambiar nombre" alCerrar={alCerrar}>
      {(cerrar) => (
        <form onSubmit={enviar(cerrar)} noValidate>
          <CampoTexto etiqueta="Nombre" autoComplete="off" error={errors.name?.message} {...register('name', REGLAS_NOMBRE_DE_EQUIPO)} />
          <div className="dialogo__acciones">
            <button type="button" className="boton-contorno boton-contorno--grande" onClick={cerrar}>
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

function Ajustes({ dispositivo }) {
  const navigate = useNavigate();
  const [abierto, setAbierto] = useState(null);
  const [clave, setClave] = useState(null);
  const { mutateAsync: generar } = useGenerarClave(dispositivo._id);
  const { mutateAsync: quitar } = useQuitarDispositivo(dispositivo._id);
  const cerrar = () => setAbierto(null);
  const { name, macAddress, hasKey, keyPrefix } = dispositivo;

  return (
    <div className="ajustes">
      <h2>Ajustes del equipo</h2>
      <dl>
        <div>
          <dt>Nombre</dt>
          <dd>{name}</dd>
          <button type="button" className="enlace" aria-label="Cambiar nombre" onClick={() => setAbierto('nombre')}>
            Cambiar
          </button>
        </div>
        <div>
          <dt>Código (MAC)</dt>
          <dd>{macAddress}</dd>
        </div>
        <div>
          <dt>Clave del equipo</dt>
          <dd>{hasKey ? `${keyPrefix}…` : 'Sin clave'}</dd>
          <button type="button" className="enlace" aria-label={hasKey ? 'Generar otra clave' : 'Generar clave'} onClick={() => setAbierto('clave')}>
            {hasKey ? 'Generar otra' : 'Generar'}
          </button>
        </div>
        <div>
          <dt>Quitar de tu cuenta</dt>
          <dd>Dejarás de verlo y de controlarlo</dd>
          <button type="button" className="enlace enlace--peligro" aria-label="Quitar equipo de tu cuenta" onClick={() => setAbierto('quitar')}>
            Quitar
          </button>
        </div>
      </dl>

      {abierto === 'nombre' && <DialogoNombre dispositivo={dispositivo} alCerrar={cerrar} />}
      {abierto === 'clave' && (
        <Confirmar
          titulo={hasKey ? '¿Generar otra clave?' : '¿Generar una clave?'}
          texto={
            hasKey
              ? 'La clave actual dejará de servir. El equipo no podrá enviar datos hasta que le pongas la nueva.'
              : 'Desde ese momento, el equipo tiene que enviar la clave para que aceptemos sus datos. Hazlo cuando puedas ponérsela.'
          }
          si="Generar clave"
          no="Ahora no"
          haciendo="Generando…"
          alCerrar={cerrar}
          alConfirmar={async () => setClave(await generar())}
        />
      )}
      {clave && <DialogoClave nombre={name} clave={clave} alCerrar={() => setClave(null)} />}
      {abierto === 'quitar' && (
        <Confirmar
          titulo={`¿Quitar ${name}?`}
          texto="Dejarás de verlo y de controlarlo. También se borran sus lecturas y su historial, y no se pueden recuperar."
          si="Quitar equipo"
          haciendo="Quitando…"
          peligro
          alCerrar={cerrar}
          alConfirmar={async () => {
            await quitar();
            toast.success(`${name} ya no está en tu cuenta`);
            navigate('/cuenta/dispositivos', { replace: true });
          }}
        />
      )}
    </div>
  );
}

export default Ajustes;
