import { Outlet } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Navbar from './Navbar.jsx';
import Footer from '../pages/publica/Footer.jsx';
import ScrollAlInicio from './ScrollAlInicio.jsx';

// Estructura común de todas las páginas
function Layout() {
  return (
    <>
      <ScrollAlInicio />
      <Navbar />
      <ToastContainer position="top-right" autoClose={3000} />
      <main id="contenido">
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

export default Layout;
