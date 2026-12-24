import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import Icono from '../ui/Icono.jsx';
import { deCuenta, nombreDeCuenta } from './enlaces';

// Botón "Mi cuenta" (o "Administración") con sus enlaces
function MenuCuenta({ user, alSalir }) {
  const { pathname } = useLocation();
  const raiz = useRef(null);
  const boton = useRef(null);
  const [abiertoEn, setAbiertoEn] = useState(null);
  const abierto = abiertoEn === pathname; // al cambiar de página se cierra solo

  useEffect(() => {
    if (!abierto) return undefined;
    const cerrarFuera = (e) => !raiz.current?.contains(e.target) && setAbiertoEn(null);
    const cerrarConEscape = (e) => {
      if (e.key !== 'Escape') return;
      setAbiertoEn(null);
      boton.current?.focus();
    };
    document.addEventListener('pointerdown', cerrarFuera);
    document.addEventListener('keydown', cerrarConEscape);
    return () => {
      document.removeEventListener('pointerdown', cerrarFuera);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [abierto]);

  return (
    <div className="menu-cuenta" ref={raiz}>
      <button
        type="button"
        ref={boton}
        className={/^\/(cuenta|admin)/.test(pathname) ? 'active' : undefined}
        aria-expanded={abierto}
        onClick={() => setAbiertoEn(abierto ? null : pathname)}
      >
        {nombreDeCuenta(user)}
        <Icono nombre="abajo" tamano={18} grosor={2.4} />
      </button>
      {abierto && (
        <ul>
          {deCuenta(user).map(({ a, texto }) => (
            <li key={a}>
              <NavLink to={a} end onClick={() => setAbiertoEn(null)}>
                {texto}
              </NavLink>
            </li>
          ))}
          <li className="menu-cuenta__salir">
            <button type="button" onClick={alSalir}>
              Cerrar sesión
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

export default MenuCuenta;
