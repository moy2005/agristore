import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router-dom';
import { CabezaDeRuta } from '../cabeza/Cabeza.jsx';
import Logo from '../marca/Logo.jsx';
import AvisoCookies from '../legal/AvisoCookies.jsx';
import Avisos from '../ui/Avisos.jsx';
import EscenaAcceso from './EscenaAcceso.jsx';
import '../../estilos/acceso.css';

const ESCENA = { '/login': 'plantula', '/register': 'vivero' }; // las demás son de recuperar

// Entrar, crear cuenta y recuperar: sin menú ni pie, solo el formulario y su escena
function AccesoLayout() {
  const { pathname } = useLocation();
  const escena = ESCENA[pathname] ?? 'regadera';
  return (
    <div className={`acceso acceso--${escena}`}>
      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      <CabezaDeRuta />
      <ScrollRestoration />
      <Avisos />
      <header className="acceso__cabecera">
        <Link to="/" aria-label="AgriStore, ir al inicio">
          <Logo />
        </Link>
        <Link to="/catalog" className="enlace">
          Volver a la tienda
        </Link>
      </header>
      <EscenaAcceso nombre={escena} />
      <main id="contenido" tabIndex={-1} key={pathname}>
        <Outlet />
      </main>
      <AvisoCookies />
    </div>
  );
}

export default AccesoLayout;
