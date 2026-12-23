import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { PRECARGA_LOGIN } from '../../lib/precargas';
import Buscador from '../ui/Buscador.jsx';
import Icono from '../ui/Icono.jsx';
import Logo from '../marca/Logo.jsx';
import MenuCuenta from './MenuCuenta.jsx';
import MenuMovil from './MenuMovil.jsx';
import { PUBLICOS } from './enlaces';
import '../../estilos/cabecera.css';

// Páginas que empiezan con una escena: la cabecera va encima, sin fondo ni buscador
const SOBRE_ESCENA = ['/', '/tu-invernadero'];

function Cabecera() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, loading, logout } = useAuth();
  const { unidades } = useCart();
  const [menuAbierto, setMenuAbierto] = useState(false);
  const encima = SOBRE_ESCENA.includes(pathname);

  const salir = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className={encima ? 'cabecera cabecera--encima sobre-oscuro' : 'cabecera'}>
      <Link to="/" className="cabecera__logo" aria-label="AgriStore, inicio">
        <Logo claro={encima} />
      </Link>

      {!encima && <Buscador key={pathname} />}

      <nav className="cabecera__enlaces" aria-label="Principal">
        {PUBLICOS.map(({ a, texto, incluye = [] }) => (
          <NavLink key={a} to={a} className={({ isActive }) => (isActive || incluye.some((ruta) => pathname.startsWith(ruta)) ? 'active' : undefined)}>
            {texto}
          </NavLink>
        ))}
        {user && <MenuCuenta user={user} alSalir={salir} />}
        {!user && (
          <NavLink to="/login" {...PRECARGA_LOGIN} style={loading ? { visibility: 'hidden' } : undefined}>
            Entrar
          </NavLink>
        )}
      </nav>

      {user?.role !== 'admin' && (
        <Link to="/cart" className="icono-boton cabecera__carrito" aria-label={`Carrito, ${unidades} ${unidades === 1 ? 'artículo' : 'artículos'}`}>
          <Icono nombre="carrito" tamano={28} />
          {unidades > 0 && <span aria-hidden="true">{unidades > 99 ? '99+' : unidades}</span>}
        </Link>
      )}
      <button type="button" className="icono-boton cabecera__menu" onClick={() => setMenuAbierto(true)} aria-label="Abrir menú">
        <Icono nombre="menu" tamano={27} />
      </button>

      {menuAbierto && <MenuMovil user={user} alCerrar={() => setMenuAbierto(false)} alSalir={salir} />}
    </header>
  );
}

export default Cabecera;
