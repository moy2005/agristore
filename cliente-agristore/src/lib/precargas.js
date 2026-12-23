// Al acercarse a "Entrar" o "Crear cuenta" se adelanta lo que esa página necesita
import { precargarTurnstile } from './turnstile';

const alAcercarse = (cargarPagina) => {
  const precargar = () => {
    precargarTurnstile();
    Promise.all([import('../components/acceso/AccesoLayout.jsx'), cargarPagina()]).catch(() => {});
  };
  return { onPointerEnter: precargar, onFocus: precargar };
};

export const PRECARGA_LOGIN = alAcercarse(() => import('../pages/acceso/EntrarPage.jsx'));
