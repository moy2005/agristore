// Mismas reglas que el servidor (passwordRule en auth.schema.js)
export const REGLAS = [
  ['8 caracteres', (c) => c.length >= 8],
  ['Una mayúscula', (c) => /[A-Z]/.test(c)],
  ['Una minúscula', (c) => /[a-z]/.test(c)],
  ['Un número', (c) => /\d/.test(c)],
  ['Un símbolo (@$!%*?&)', (c) => /[@$!%*?&]/.test(c)],
];

// Para react-hook-form: true, o el texto del error
export const validarContrasena = (contrasena) => REGLAS.every(([, cumple]) => cumple(contrasena)) || 'A la contraseña le falta algo de la lista';
