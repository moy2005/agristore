import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import Buscador from '../ui/Buscador.jsx';
import Icono from '../ui/Icono.jsx';
import Logo from '../marca/Logo.jsx';
import { deCuenta, nombreDeCuenta, PUBLICOS } from './enlaces';

// Menú a pantalla completa. <dialog> se encarga del foco, de Escape y de bloquear lo de atrás.
function MenuMovil({ user, alCerrar, alSalir }) {
  const dialogo = useRef(null);

  useEffect(() => {
    const actual = dialogo.current;
    actual.showModal();
    // En una pantalla ancha este menú no existe
    const ancha = window.matchMedia('(min-width: 901px)');
    const cerrar = () => ancha.matches && actual.close();
    ancha.addEventListener('change', cerrar);
    return () => ancha.removeEventListener('change', cerrar);
  }, []);

  const cerrar = () => dialogo.current.close();

  const enlace = ({ a, texto }) => (
    <li key={a}>
      <NavLink to={a} end onClick={cerrar}>
        {texto}
      </NavLink>
    </li>
  );

  return (
    <dialog className="menu-movil sobre-oscuro" ref={dialogo} onClose={alCerrar} aria-label="Menú">
      <div className="menu-movil__barra">
        <Logo claro />
        <button type="button" className="icono-boton" onClick={cerrar} aria-label="Cerrar menú">
          <Icono nombre="cerrar" tamano={27} />
        </button>
      </div>
      <Buscador variante="menu" alNavegar={cerrar} />
      <nav aria-label="Menú">
        <ul className="menu-movil__principal">{PUBLICOS.map(enlace)}</ul>
        {user && <h2>{nombreDeCuenta(user)}</h2>}
        <ul className="menu-movil__cuenta">
          {(user
            ? deCuenta(user)
            : [
                { a: '/login', texto: 'Entrar' },
                { a: '/register', texto: 'Crear cuenta' },
              ]
          ).map(enlace)}
          {user && (
            <li>
              <button
                type="button"
                onClick={() => {
                  cerrar();
                  alSalir();
                }}
              >
                Cerrar sesión
              </button>
            </li>
          )}
        </ul>
      </nav>
    </dialog>
  );
}

export default MenuMovil;
