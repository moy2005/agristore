import { useEffect, useRef } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { deCuenta } from '../../components/estructura/enlaces';
import { useAuth } from '../../context/AuthContext';
import '../../estilos/info.css';
import '../../estilos/cuenta.css';

// Mis pedidos, Mis dispositivos y Mis datos comparten el menú de la izquierda (arriba en el celular)
function CuentaLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const menu = useRef(null);

  // En el celular el menú se desplaza de lado: la página actual siempre queda a la vista
  useEffect(() => {
    const tira = menu.current;
    const actual = tira?.querySelector('[aria-current]');
    if (actual) tira.scrollLeft = actual.offsetLeft - (tira.clientWidth - actual.offsetWidth) / 2;
  }, [pathname]);

  const salir = () => {
    logout();
    navigate('/login');
  };

  return (
    <section className="cuenta">
      <nav className="indice cuenta__menu" aria-label="Mi cuenta" ref={menu}>
        {deCuenta(user).map(({ a, texto }) => (
          <NavLink key={a} to={a} end>
            {texto}
          </NavLink>
        ))}
        <button type="button" onClick={salir}>
          Cerrar sesión
        </button>
      </nav>
      <div>
        <Outlet />
      </div>
    </section>
  );
}

export default CuentaLayout;
