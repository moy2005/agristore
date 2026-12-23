import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useCategories } from '../context/CategoryContext';
import Cabecera from './estructura/Cabecera.jsx';
import Pie from './estructura/Pie.jsx';
import ScrollAlInicio from './ScrollAlInicio.jsx';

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
      <ScrollAlInicio />
      <Cabecera />
      <ToastContainer position="top-right" autoClose={3000} />
      <main id="contenido" tabIndex={-1}>
        <Outlet />
      </main>
      <Pie />
    </>
  );
}

export default Layout;
