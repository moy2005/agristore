import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { sendContactRequest } from '../../api/contact';
import { useAuth } from '../../context/AuthContext';
import { useCaptcha } from '../../hooks/useCaptcha';
import { CORREO, limpio } from '../../lib/correo';
import { mensajeDeError } from '../../lib/formato';
import AvisoDatos from '../legal/AvisoDatos.jsx';
import Turnstile from '../seguridad/Turnstile';
import CampoTexto from '../ui/CampoTexto.jsx';

const TEXTO_BOTON = { listo: 'Enviar mensaje', verificando: 'Verificando…', enviando: 'Enviando…' };
const VACIO = { nombre: '', email: '', telefono: '', asunto: '', mensaje: '', sitio_web: '' };
const enfocar = (titulo) => titulo?.focus(); // el lector de pantalla anuncia que cambió la pantalla

const entre = (min, corto, max) => ({
  setValueAs: limpio,
  minLength: { value: min, message: corto },
  maxLength: { value: max, message: `Usa ${max} caracteres o menos` },
});

function FormularioContacto() {
  const { user } = useAuth();
  // Con sesión abierta no hace falta volver a escribir quién eres
  const inicial = useMemo(
    () => (user ? { ...VACIO, nombre: `${user.realName} ${user.lastName}`, email: user.email, telefono: user.phoneNumber ?? '' } : VACIO),
    [user],
  );
  const { register, handleSubmit, reset, formState } = useForm({
    defaultValues: VACIO,
    values: inicial,
    resetOptions: { keepDirtyValues: true },
  });
  const { errors } = formState;
  const { captchaRef, estado, enviar } = useCaptcha();
  const [enviadoDe, setEnviadoDe] = useState(null);
  const [fallo, setFallo] = useState(null);

  if (enviadoDe) {
    return (
      <div className="contacto__formulario contacto__enviado">
        <h2 ref={enfocar} tabIndex={-1}>
          Recibimos tu mensaje
        </h2>
        <p>
          Te responderemos a <b>{enviadoDe}</b>.
        </p>
        <button type="button" className="enlace" onClick={() => setEnviadoDe(null)}>
          Enviar otro mensaje
        </button>
      </div>
    );
  }

  const alEnviar = handleSubmit(async (datos) => {
    setFallo(null);
    try {
      await enviar((token) => sendContactRequest(datos, token));
      reset(inicial);
      setEnviadoDe(datos.email);
    } catch (error) {
      setFallo(mensajeDeError(error, 'No pudimos enviar tu mensaje. Revisa tu conexión e inténtalo de nuevo.'));
    }
  });

  return (
    <form className="contacto__formulario" onSubmit={alEnviar} noValidate>
      <div className="contacto__par">
        <CampoTexto
          etiqueta="Nombre"
          autoComplete="name"
          error={errors.nombre?.message}
          {...register('nombre', { required: 'Escribe tu nombre', ...entre(2, 'Escribe al menos 2 letras', 100) })}
        />
        <CampoTexto
          etiqueta="Teléfono"
          opcional
          type="tel"
          autoComplete="tel"
          error={errors.telefono?.message}
          {...register('telefono', {
            setValueAs: (texto) => texto.replace(/[()]/g, '').trim(),
            pattern: { value: /^\+?[\d\s-]{10,20}$/, message: 'Escribe los 10 dígitos' },
          })}
        />
      </div>
      <CampoTexto
        etiqueta="Correo electrónico"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email', { setValueAs: limpio, required: 'Escribe tu correo', pattern: CORREO })}
      />
      <CampoTexto
        etiqueta="Asunto"
        error={errors.asunto?.message}
        {...register('asunto', { required: 'Escribe el asunto', ...entre(3, 'Escribe al menos 3 letras', 120) })}
      />
      <CampoTexto
        etiqueta="Mensaje"
        filas={5}
        error={errors.mensaje?.message}
        {...register('mensaje', { required: 'Escribe tu mensaje', ...entre(10, 'Cuéntanos un poco más', 3000) })}
      />
      {/* Campo trampa para bots: fuera de la vista y del orden de tabulación */}
      <label className="contacto__trampa" aria-hidden="true">
        Sitio web
        <input tabIndex={-1} autoComplete="off" {...register('sitio_web')} />
      </label>
      <Turnstile ref={captchaRef} action="contact" />
      {fallo && (
        <p className="error-campo" role="alert">
          {fallo}
        </p>
      )}
      <button type="submit" className="boton" disabled={estado !== 'listo'}>
        {TEXTO_BOTON[estado]}
      </button>
      <AvisoDatos de="contacto" />
    </form>
  );
}

export default FormularioContacto;
