// Versiones y plazos de las páginas legales. El servidor los compara con lo que hace de verdad
// (tests/legal.test.js): si cambia un plazo allá, esa prueba falla hasta corregirlo aquí.

// Fecha del texto vigente. Al cambiar una página se cambia su fecha; la de términos se guarda
// con cada cuenta nueva. Los textos anteriores quedan en el historial de git.
export const VERSIONES = { terminos: '2026-12-29', privacidad: '2026-12-29', cookies: '2026-12-29' };

export const MINUTOS_ACCESO = 15;
export const DIAS_SESION = 7;
export const DIAS_MENSAJES = 365;
export const DIAS_LECTURAS = 90;
