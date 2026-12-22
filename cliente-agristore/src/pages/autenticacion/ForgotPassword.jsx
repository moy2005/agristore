import { Link } from 'react-router-dom';
import { useState } from 'react';
import './../../styles/forgotPassword.css';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { API_URL } from '../../config/env.js';
import Turnstile from '../../components/seguridad/Turnstile';
import { useCaptcha } from '../../hooks/useCaptcha';

const TEXTO_BOTON = { listo: 'Enviar', verificando: 'Verificando…', enviando: 'Enviando…' };

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const { captchaRef, estado, enviar } = useCaptcha();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const response = await enviar((token) => fetch(`${API_URL}/forgot-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'cf-turnstile-response': token },
                body: JSON.stringify({ email }),
            }));
            const data = await response.json().catch(() => ({}));
            const message = Array.isArray(data) ? data[0] : data.message;

            // El servidor responde lo mismo exista o no la cuenta
            if (response.ok) {
                toast.success(message);
            } else {
                toast.error(message || 'No se pudo enviar el correo, inténtalo de nuevo');
            }
        } catch (error) {
            toast.error(error.esCaptcha ? error.message : 'No se pudo conectar con el servidor');
        }
    };

    return (
        <div className="forgot-password-container fondo">
            <div className="forgot-password-box fondo">
                <h1 className="forgot-password-title">Recuperación de contraseña</h1>

                <form onSubmit={handleSubmit}>
                    <input
                        type="email"
                        required
                        placeholder="Ingresa tu correo"
                        value={email}
                        className="input-field"
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <Turnstile ref={captchaRef} action="recover" />

                    <button type="submit" className="submit-button" disabled={estado !== 'listo'} aria-live="polite">
                        {TEXTO_BOTON[estado]}
                    </button>
                </form>

                <Link to="/login" className="back-to-login">Volver al inicio de sesión</Link>
            </div>
        </div>
    );
};

export default ForgotPassword;
