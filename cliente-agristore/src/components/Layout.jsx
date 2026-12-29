import { Outlet, ScrollRestoration } from 'react-router-dom';
import { CabezaDeRuta } from './cabeza/Cabeza.jsx';
import Cabecera from './estructura/Cabecera.jsx';
import Pie from './estructura/Pie.jsx';
import AvisoCookies from './legal/AvisoCookies.jsx';
import Avisos from './ui/Avisos.jsx';

// Estructura común de todas las páginas
function Layout() {
  return (
    <>
      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      <CabezaDeRuta />
      {/* Página nueva: arriba. Al volver atrás: donde se estaba */}
      <ScrollRestoration />
      <Cabecera />
      <Avisos />
      <main id="contenido" tabIndex={-1}>
        <Outlet />
      </main>
      <Pie />
      <AvisoCookies />
    </>
  );
}

export default Layout;
