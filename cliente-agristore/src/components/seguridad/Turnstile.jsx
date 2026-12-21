// Widget de Cloudflare Turnstile (verificación anti-bots, casi siempre invisible para el usuario).
// Entrega el token con onToken(token) y lo limpia con onToken(null) cuando expira o falla.
// Cada token sirve una sola vez: después de enviar el formulario, llama a ref.current.reset().

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { TURNSTILE_SITE_KEY } from '../../config/env.js';
import '../../styles/turnstile.css';

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise;

// Carga el script de Cloudflare una sola vez para toda la app
const loadTurnstile = () => {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    scriptPromise ??= new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = SCRIPT_URL;
        script.async = true;
        script.onload = () => resolve(window.turnstile);
        script.onerror = () => {
            scriptPromise = undefined;
            reject(new Error('No se pudo cargar Turnstile'));
        };
        document.head.appendChild(script);
    });
    return scriptPromise;
};

// eslint-disable-next-line react/prop-types -- los tipos de props llegan con TypeScript (fase 13)
const Turnstile = forwardRef(function Turnstile({ action, onToken }, ref) {
    const containerRef = useRef(null);
    const widgetIdRef = useRef(null);
    const onTokenRef = useRef(onToken);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        onTokenRef.current = onToken;
    }, [onToken]);

    useImperativeHandle(ref, () => ({
        reset() {
            onTokenRef.current?.(null);
            if (widgetIdRef.current !== null) window.turnstile?.reset(widgetIdRef.current);
        },
    }), []);

    useEffect(() => {
        let cancelled = false;

        loadTurnstile()
            .then((turnstile) => {
                if (cancelled || !containerRef.current) return;
                widgetIdRef.current = turnstile.render(containerRef.current, {
                    sitekey: TURNSTILE_SITE_KEY,
                    action,
                    language: 'es',
                    theme: 'light',
                    callback: (token) => onTokenRef.current?.(token),
                    'expired-callback': () => onTokenRef.current?.(null),
                    'error-callback': () => onTokenRef.current?.(null),
                });
            })
            .catch(() => {
                if (!cancelled) setLoadError(true);
            });

        return () => {
            cancelled = true;
            if (widgetIdRef.current !== null) {
                window.turnstile?.remove(widgetIdRef.current);
                widgetIdRef.current = null;
            }
        };
    }, [action]);

    return (
        <div className="turnstile">
            <div ref={containerRef} />
            {loadError && (
                <p className="turnstile-error" role="alert">
                    No se pudo cargar la verificación de seguridad. Revisa tu conexión o desactiva el bloqueador de contenido.
                </p>
            )}
        </div>
    );
});

export default Turnstile;
