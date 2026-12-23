import { useEffect } from 'react';
import { Outlet, ScrollRestoration } from 'react-router-dom';
import { useCategories } from '../context/CategoryContext';
import Cabecera from './estructura/Cabecera.jsx';
import Pie from './estructura/Pie.jsx';
import Avisos from './ui/Avisos.jsx';

// Estructura común de todas las páginas
function Layout() {
  const { getCategories } = useCategories();

  useEffect(() => {
    // Las usan el pie, el inicio y el catálogo. Si falla, la página funciona sin ellas
    getCategories().catch(() => {});
  }, [getCategories]);

  return (
    <>
      <a href="#contenido" className="saltar">
        Saltar al contenido
      </a>
      {/* Página nueva: arriba. Al volver atrás: donde se estaba */}
      <ScrollRestoration />
      <Cabecera />
      <Avisos />
      <main id="contenido" tabIndex={-1}>
        <Outlet />
      </main>
      <Pie />
    </>
  );
}

export default Layout;
