// Reglas de react-hook-form para los datos de una cuenta y de sus equipos.
// Son las mismas del servidor (auth.schema.js y dispositivos.schema.js)
import { CORREO, limpio } from './correo';

// `de`: «tu» en la cuenta propia, «su» cuando la edita la administración
export const reglasDeNombre = (cual, de = 'tu') => ({
  setValueAs: limpio,
  required: `Escribe ${de} ${cual}`,
  minLength: { value: 2, message: 'Escribe al menos 2 letras' },
  maxLength: { value: 50, message: 'Usa 50 letras o menos' },
  pattern: { value: /^\p{L}[\p{L}\p{M}\s'’.-]*$/u, message: 'Usa solo letras y espacios' },
});

export const REGLAS_CORREO = { setValueAs: limpio, required: 'Escribe tu correo', pattern: CORREO };

export const REGLAS_TELEFONO = {
  setValueAs: (texto) => texto.replace(/[\s()-]/g, ''),
  required: 'Escribe tu teléfono',
  pattern: { value: /^\d{10}$/, message: 'Escribe los 10 dígitos, sin +52' },
};

export const REGLAS_NOMBRE_DE_EQUIPO = {
  setValueAs: limpio,
  required: 'Ponle un nombre',
  minLength: { value: 3, message: 'Usa al menos 3 letras' },
  maxLength: { value: 50, message: 'Usa 50 letras o menos' },
};
