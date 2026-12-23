// Widget de Cloudflare Turnstile (verificación anti-bots, casi siempre invisible para el usuario).
// Se usa con el hook useCaptcha, que pide el token con ref.current.obtenerToken().

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { TURNSTILE_SITE_KEY } from '../../config/env.js';
import { cargarTurnstile } from '../../lib/turnstile.js';
import '../../estilos/turnstile.css';

const ESPERA_MS = 30_000;
// Con esCaptcha, mensajeDeError muestra este texto en lugar del genérico de cada formulario
const crearFallo = () =>
    Object.assign(new Error('No se pudo completar la verificación de seguridad. Inténtalo de nuevo.'), { esCaptcha: true });

const Turnstile = forwardRef(function Turnstile({ action }, ref) {
    const containerRef = useRef(null);
    const widgetIdRef = useRef(null);
    const tokenRef = useRef(null);
    const pendienteRef = useRef(null); // envío que espera el token
    const interactivoRef = useRef(false);
    const [loadError, setLoadError] = useState(false);
    const [pideCasilla, setPideCasilla] = useState(false);

    useImperativeHandle(ref, () => ({
        obtenerToken() {
            if (tokenRef.current) return Promise.resolve(tokenRef.current);
            return new Promise((resolve, reject) => {
                const timer = setTimeout(() => {
                    // Si Cloudflare pidió marcar la casilla, se espera a la persona sin límite
                    if (!interactivoRef.current) pendienteRef.current?.reject(crearFallo());
                }, ESPERA_MS);
                const cerrar = (fn) => (valor) => {
                    clearTimeout(timer);
                    pendienteRef.current = null;
                    fn(valor);
                };
                pendienteRef.current = { resolve: cerrar(resolve), reject: cerrar(reject) };
            });
        },
        reset() {
            tokenRef.current = null;
            if (widgetIdRef.current !== null) window.turnstile?.reset(widgetIdRef.current);
        },
    }), []);

    useEffect(() => {
        let cancelled = false;
        const casilla = (visible) => {
            interactivoRef.current = visible;
            setPideCasilla(visible);
        };

        cargarTurnstile()
            .then((turnstile) => {
                if (cancelled || !containerRef.current) return;
                widgetIdRef.current = turnstile.render(containerRef.current, {
                    sitekey: TURNSTILE_SITE_KEY,
                    action,
                    language: 'es',
                    theme: 'light',
                    appearance: 'interaction-only', // el recuadro solo aparece si hay que marcarlo
                    callback: (token) => {
                        tokenRef.current = token;
                        casilla(false);
                        pendienteRef.current?.resolve(token);
                    },
                    'before-interactive-callback': () => casilla(true),
                    'after-interactive-callback': () => casilla(false),
                    'expired-callback': () => { tokenRef.current = null; },
                    'error-callback': () => {
                        tokenRef.current = null;
                        pendienteRef.current?.reject(crearFallo());
                    },
                });
            })
            .catch(() => {
                if (cancelled) return;
                setLoadError(true);
                pendienteRef.current?.reject(crearFallo());
            });

        return () => {
            cancelled = true;
            tokenRef.current = null;
            if (widgetIdRef.current !== null) {
                window.turnstile?.remove(widgetIdRef.current);
                widgetIdRef.current = null;
            }
        };
    }, [action]);

    return (
        <div className="turnstile" data-visible={pideCasilla || undefined}>
            <div ref={containerRef} />
            <p role="status">
                {pideCasilla && 'Marca la casilla para continuar.'}
            </p>
            {loadError && (
                <p className="turnstile__error" role="alert">
                    No se pudo cargar la verificación de seguridad. Revisa tu conexión o desactiva el bloqueador de contenido y recarga la página.
                </p>
            )}
        </div>
    );
});

export default Turnstile;
