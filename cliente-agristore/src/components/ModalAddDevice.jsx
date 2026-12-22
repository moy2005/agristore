import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { mensajeDeError } from '../lib/formato';
import '../styles/tienda.css';

// Alta de un dispositivo IoT con su código (MAC) y un nombre para reconocerlo
const ModalAddDevice = ({ onClose, onSubmit }) => {
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
    const [errorServidor, setErrorServidor] = useState(null);
    const primerCampo = useRef(null);
    const { ref: refNombre, ...campoNombre } = register('name', {
        required: 'Escribe un nombre para el dispositivo',
        maxLength: { value: 60, message: 'Máximo 60 caracteres' },
    });

    useEffect(() => {
        primerCampo.current?.focus();
        const alPresionar = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', alPresionar);
        return () => window.removeEventListener('keydown', alPresionar);
    }, [onClose]);

    const enviar = handleSubmit(async (datos) => {
        setErrorServidor(null);
        try {
            await onSubmit({ name: datos.name.trim(), macAddress: datos.macAddress.trim().toUpperCase() });
            onClose();
        } catch (error) {
            setErrorServidor(mensajeDeError(error, 'No se pudo agregar el dispositivo'));
        }
    });

    return (
        <div className="tienda-modal-fondo" onClick={onClose}>
            <div
                className="tienda-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-agregar-dispositivo"
                onClick={(e) => e.stopPropagation()}
            >
                <h2 id="titulo-agregar-dispositivo">Agregar dispositivo</h2>
                <form onSubmit={enviar} className="tienda-formulario" noValidate>
                    <label className="tienda-campo">
                        <span>Nombre del dispositivo</span>
                        <input
                            {...campoNombre}
                            ref={(el) => { refNombre(el); primerCampo.current = el; }}
                            placeholder="Invernadero norte"
                            aria-invalid={Boolean(errors.name)}
                        />
                        {errors.name && <small className="tienda-error">{errors.name.message}</small>}
                    </label>
                    <label className="tienda-campo">
                        <span>Código del dispositivo (MAC)</span>
                        <input
                            {...register('macAddress', {
                                required: 'Escribe el código impreso en el dispositivo',
                                pattern: {
                                    value: /^([0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}$/,
                                    message: 'Formato esperado: AA:BB:CC:DD:EE:FF',
                                },
                            })}
                            placeholder="AA:BB:CC:DD:EE:FF"
                            autoComplete="off"
                            spellCheck={false}
                            aria-invalid={Boolean(errors.macAddress)}
                        />
                        {errors.macAddress && <small className="tienda-error">{errors.macAddress.message}</small>}
                    </label>
                    {errorServidor && <p className="tienda-error" role="alert">{errorServidor}</p>}
                    <div className="tienda-acciones">
                        <button type="button" className="tienda-boton tienda-boton--secundario" onClick={onClose}>
                            Cancelar
                        </button>
                        <button type="submit" className="tienda-boton" disabled={isSubmitting}>
                            {isSubmitting ? 'Agregando…' : 'Agregar dispositivo'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ModalAddDevice;
