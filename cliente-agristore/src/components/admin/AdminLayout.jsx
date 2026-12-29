import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';
import { CabezaDeRuta } from '../cabeza/Cabeza.jsx';
import { usePendientes } from '../../consultas/admin';
import { useAuth } from '../../context/AuthContext';
import { ADMIN } from '../estructura/enlaces';
import Logo from '../marca/Logo.jsx';
import Avisos from '../ui/Avisos.jsx';
import Icono from '../ui/Icono.jsx';
import IconoMenu from './IconoMenu.jsx';
import '../../estilos/admin.css';

const PENDIENTE = {
  '/admin/pedidos': ['pedidos', 'por enviar'],
  '/admin/mensajes': ['mensajes', 'sin leer'],
};

function Menu({ alNavegar }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { data: pendientes } = usePendientes();

  const salir = () => {
    alNavegar?.();
    logout();
    navigate('/login');
  };

  return (
    <nav aria-label="Administración">
      <ul>
        {ADMIN.map(({ a, texto }) => {
          const [clave, que] = PENDIENTE[a] ?? [];
          const cuantos = pendientes?.[clave];
          return (
            <li key={a}>
              <NavLink to={a} end={a === '/admin'} onClick={alNavegar}>
                <IconoMenu de={a} />
                {texto}
                {cuantos > 0 && (
                  <b>
                    {cuantos > 99 ? '99+' : cuantos}
                    <span className="solo-lectores"> {que}</span>
                  </b>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
      <ul className="admin__salida">
        <li>
          <Link to="/" onClick={alNavegar}>
            Ver la tienda
          </Link>
        </li>
        <li>
          <NavLink to="/admin/datos" onClick={alNavegar}>
            Mis datos
          </NavLink>
        </li>
        <li>
          <button type="button" onClick={salir}>
            Cerrar sesión
          </button>
        </li>
      </ul>
    </nav>
  );
}

// En pantallas angostas el menú ocupa todo. <dialog> se encarga del foco, de Escape y de lo de atrás.
function MenuAbierto({ alCerrar }) {
  const dialogo = useRef(null);

  useEffect(() => {
    const actual = dialogo.current;
    actual.showModal();
    const ancha = window.matchMedia('(min-width: 1100px)');
    const cerrar = () => ancha.matches && actual.close();
    ancha.addEventListener('change', cerrar);
    return () => {
      ancha.removeEventListener('change', cerrar);
      actual.close();
    };
  }, []);

  const cerrar = () => dialogo.current?.close();

  return (
    <dialog className="admin__menu admin__menu--abierto sobre-oscuro" ref={dialogo} onClose={alCerrar} aria-label="Menú">
      <div className="admin__barra">
        <Logo claro />
        <button type="button" className="icono-boton" onClick={cerrar} aria-label="Cerrar menú">
          <Icono nombre="cerrar" tamano={27} />
        </button>
      </div>
      <Menu alNavegar={cerrar} />
    </dialog>
  );
}

// El panel de un invernadero va de borde a borde; Inicio y Reportes usan todo el ancho
const claseDe = (ruta) => {
  if (/^\/admin\/dispositivos\/[^/]+\/?$/.test(ruta)) return 'trabajo trabajo--completo';
  return /^\/admin(\/reportes)?\/?$/.test(ruta) ? 'trabajo trabajo--ancho' : 'trabajo';
};

// Administración: menú fijo a un lado y el trabajo al otro, sin la cabecera ni el pie de la tienda
function AdminLayout() {
  const { pathname } = useLocation();
  const [abierto, setAbierto] = useState(false);

  return (
    <div className="admin">
      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      <CabezaDeRuta />
      <ScrollRestoration />
      <Avisos />
      <aside className="admin__menu admin__menu--fijo sobre-oscuro" aria-label="Administración">
        <Link to="/admin" className="admin__logo" aria-label="AgriStore, inicio de administración">
          <Logo claro />
        </Link>
        <Menu />
      </aside>
      <header className="admin__barra admin__barra--fija sobre-oscuro">
        <Link to="/admin" aria-label="AgriStore, inicio de administración">
          <Logo claro />
        </Link>
        <button type="button" className="icono-boton" onClick={() => setAbierto(true)} aria-label="Abrir menú">
          <Icono nombre="menu" tamano={27} />
        </button>
      </header>
      {abierto && <MenuAbierto alCerrar={() => setAbierto(false)} />}
      <main id="contenido" tabIndex={-1} className={claseDe(pathname)}>
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
