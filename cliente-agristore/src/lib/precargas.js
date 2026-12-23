// Al acercarse a "Entrar" o "Crear cuenta" se adelanta lo que esa página necesita
import { precargarTurnstile } from './turnstile';

const alAcercarse = (cargarPagina) => {
  const precargar = () => {
    precargarTurnstile();
    cargarPagina().catch(() => {});
  };
  return { onPointerEnter: precargar, onFocus: precargar };
};

export const PRECARGA_LOGIN = alAcercarse(() => import('../pages/autenticacion/LoginPage'));
export const PRECARGA_REGISTRO = alAcercarse(() => import('../pages/autenticacion/RegisterPage'));
