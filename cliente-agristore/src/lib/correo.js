export const limpio = (texto) => texto.trim();

// Regla de react-hook-form para un correo
export const CORREO = { value: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, message: 'Revisa el correo: debe ser como nombre@correo.com' };
