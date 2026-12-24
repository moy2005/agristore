import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useAgregarDispositivo } from '../../consultas/dispositivos';
import { mensajeDeError } from '../../lib/formato';
import { escribirMac, MAC } from '../../lib/invernadero/equipo';
import { REGLAS_NOMBRE_DE_EQUIPO } from '../../lib/reglas';
import CampoTexto from '../ui/CampoTexto.jsx';
import Dialogo from '../ui/Dialogo.jsx';

function DialogoAgregar({ alAgregar, alCerrar }) {
  const { register, handleSubmit, setError, setValue, formState } = useForm();
  const { errors, isSubmitting } = formState;
  const { mutateAsync: agregar } = useAgregarDispositivo();
  const [fallo, setFallo] = useState(null);

  // Los dos puntos se ponen solos mientras se escribe al final; al corregir en medio, se respeta el cursor
  const alEscribirMac = ({ target }) => {
    if (target.selectionStart === target.value.length) setValue('macAddress', escribirMac(target.value));
  };

  const enviar = (cerrar) =>
    handleSubmit(async (datos) => {
      setFallo(null);
      try {
        const nuevo = await agregar(datos);
        cerrar();
        alAgregar(nuevo);
      } catch (error) {
        if (error.response?.data?.code === 'DEVICE_TAKEN') {
          setError('macAddress', { message: 'Ese código ya está en una cuenta. Revisa que esté bien escrito.' }, { shouldFocus: true });
        } else setFallo(mensajeDeError(error, 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.'));
      }
    });

  return (
    <Dialogo titulo="Agregar dispositivo" texto="El código viene impreso en el equipo." alCerrar={alCerrar}>
      {(cerrar) => (
        <form onSubmit={enviar(cerrar)} noValidate>
          {fallo && (
            <p className="nota-error" role="alert">
              {fallo}
            </p>
          )}
          <CampoTexto etiqueta="Nombre" placeholder="Invernadero norte" autoComplete="off" error={errors.name?.message} {...register('name', REGLAS_NOMBRE_DE_EQUIPO)} />
          <CampoTexto
            etiqueta="Código del dispositivo (MAC)"
            placeholder="AA:BB:CC:DD:EE:FF"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            ayuda="Seis pares de letras y números."
            error={errors.macAddress?.message}
            {...register('macAddress', {
              setValueAs: (texto = '') => escribirMac(texto),
              required: 'Escribe el código',
              pattern: { value: MAC, message: 'Son seis pares de números y letras de la A a la F' },
              onChange: alEscribirMac,
            })}
          />
          <div className="dialogo__acciones">
            <button type="button" className="boton-contorno boton-contorno--grande" onClick={cerrar}>
              Cancelar
            </button>
            <button type="submit" className="boton" disabled={isSubmitting}>
              {isSubmitting ? 'Agregando…' : 'Agregar'}
            </button>
          </div>
        </form>
      )}
    </Dialogo>
  );
}

export default DialogoAgregar;
