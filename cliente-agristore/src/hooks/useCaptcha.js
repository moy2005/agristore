// Envío de formularios protegidos con Turnstile. El botón se puede pulsar desde el inicio:
// si la verificación no ha terminado, el envío la espera y `estado` indica en qué paso va.
//
//   const { captchaRef, estado, enviar } = useCaptcha();
//   await enviar((token) => loginRequest(datos, token));

import { useCallback, useRef, useState } from 'react';

export function useCaptcha() {
    const captchaRef = useRef(null);
    const [estado, setEstado] = useState('listo'); // listo | verificando | enviando

    const enviar = useCallback(async (peticion) => {
        setEstado('verificando');
        try {
            const token = await captchaRef.current.obtenerToken();
            setEstado('enviando');
            return await peticion(token);
        } finally {
            // Cada token sirve una vez: se pide otro por si hay que reintentar
            captchaRef.current?.reset();
            setEstado('listo');
        }
    }, []);

    return { captchaRef, estado, enviar };
}
