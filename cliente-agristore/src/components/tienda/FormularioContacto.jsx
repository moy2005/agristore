import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import Turnstile from '../seguridad/Turnstile';
import { sendContactRequest } from '../../api/contact';
import { mensajeDeError } from '../../lib/formato';

export default function FormularioContacto() {
    const { register, handleSubmit, reset, formState: { errors } } = useForm();
    const [captcha, setCaptcha] = useState(null);
    const [enviando, setEnviando] = useState(false);
    const [enviado, setEnviado] = useState(false);
    const captchaRef = useRef(null);
    const confirmacionRef = useRef(null);

    // Lleva la vista a la confirmación y le da el foco (lectores de pantalla)
    useEffect(() => {
        if (enviado) confirmacionRef.current?.focus();
    }, [enviado]);

    const enviar = handleSubmit(async (datos) => {
        setEnviando(true);
        try {
            const { data } = await sendContactRequest(datos, captcha);
            setEnviado(true);
            reset();
            toast.success(data.message);
        } catch (error) {
            toast.error(mensajeDeError(error, 'No se pudo enviar el mensaje'));
        } finally {
            captchaRef.current?.reset();
            setEnviando(false);
        }
    });

    if (enviado) {
        return (
            <div className="tienda-tarjeta" role="status" tabIndex={-1} ref={confirmacionRef}>
                <h2>Mensaje enviado</h2>
                <p>Gracias por escribirnos. Te responderemos al correo que nos dejaste.</p>
                <button type="button" className="tienda-enlace" onClick={() => setEnviado(false)}>Enviar otro mensaje</button>
            </div>
        );
    }

    const error = (campo) => errors[campo] && <small role="alert">{errors[campo].message}</small>;

    return (
        <form className="tienda-tarjeta" onSubmit={enviar} noValidate aria-labelledby="contacto-titulo">
            <h2 id="contacto-titulo">Escríbenos</h2>
            <div className="tienda-formulario">
                <label className="tienda-campo">
                    <span>Nombre</span>
                    <input autoComplete="name" {...register('nombre', { required: 'Escribe tu nombre', minLength: { value: 2, message: 'Es demasiado corto' }, maxLength: { value: 100, message: 'Es demasiado largo' } })} />
                    {error('nombre')}
                </label>
                <label className="tienda-campo">
                    <span>Correo electrónico</span>
                    <input type="email" autoComplete="email" {...register('email', { required: 'Escribe tu correo', pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Correo no válido' } })} />
                    {error('email')}
                </label>
                <label className="tienda-campo">
                    <span>Teléfono (opcional)</span>
                    <input type="tel" autoComplete="tel" {...register('telefono', { pattern: { value: /^\+?[\d\s-]{10,20}$/, message: 'Teléfono no válido' } })} />
                    {error('telefono')}
                </label>
                <label className="tienda-campo">
                    <span>Asunto</span>
                    <input {...register('asunto', { required: 'Escribe el asunto', minLength: { value: 3, message: 'Es demasiado corto' }, maxLength: { value: 120, message: 'Es demasiado largo' } })} />
                    {error('asunto')}
                </label>
                <label className="tienda-campo tienda-campo--ancho">
                    <span>Mensaje</span>
                    <textarea rows={5} {...register('mensaje', { required: 'Escribe tu mensaje', minLength: { value: 10, message: 'Cuéntanos un poco más (10 caracteres mínimo)' }, maxLength: { value: 3000, message: 'Máximo 3000 caracteres' } })} />
                    {error('mensaje')}
                </label>
                {/* Campo trampa para bots: fuera de la vista y del orden de tabulación */}
                <label className="tienda-trampa" aria-hidden="true">
                    Sitio web
                    <input tabIndex={-1} autoComplete="off" {...register('sitio_web')} />
                </label>
            </div>
            <Turnstile ref={captchaRef} action="contact" onToken={setCaptcha} />
            <button type="submit" className="tienda-boton" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar mensaje'}</button>
            <p className="tienda-nota">Usamos tus datos solo para responder a este mensaje.</p>
        </form>
    );
}
