// Carga del script de Cloudflare Turnstile, una sola vez para toda la aplicación.

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let promesa;

export const cargarTurnstile = () => {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    promesa ??= new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = SCRIPT_URL;
        script.async = true;
        script.onload = () => resolve(window.turnstile);
        script.onerror = () => {
            promesa = undefined;
            script.remove();
            reject(new Error('No se pudo cargar Turnstile'));
        };
        document.head.appendChild(script);
    });
    return promesa;
};

// Adelanta la descarga. Si falla no pasa nada: el widget lo vuelve a intentar y avisa.
export const precargarTurnstile = () => {
    cargarTurnstile().catch(() => {});
};
