import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCategorias } from '../../consultas/categorias';
import { categoriasDeInicio } from '../../lib/categorias';
import { configurarCookies } from '../../lib/cookies';
import { rutaDeCategoria } from '../../lib/direcciones';
import { usePausa } from '../../lib/movimiento';
import Logo from '../marca/Logo.jsx';
import { deCuenta } from './enlaces';
import '../../estilos/pie.css';

const AGRISTORE = [
  { a: '/tu-invernadero', texto: 'Tu invernadero' },
  { a: '/nosotros', texto: 'Nosotros' },
  { a: '/contact', texto: 'Contacto' },
  { a: '/location', texto: 'Ubicación' },
  { a: '/preguntas-frecuentes', texto: 'Preguntas frecuentes' },
  { a: '/politicas', texto: 'Políticas de la tienda' },
];

const VISITANTE = [
  { a: '/login', texto: 'Entrar' },
  { a: '/register', texto: 'Crear cuenta' },
];

const Columna = ({ titulo, enlaces, doble }) => (
  <div className={doble ? 'pie__columna pie__columna--doble' : 'pie__columna'}>
    <h2>{titulo}</h2>
    <ul>
      {enlaces.map(({ a, texto }) => (
        <li key={a}>
          <Link to={a}>{texto}</Link>
        </li>
      ))}
    </ul>
  </div>
);

function Pie() {
  const { user } = useAuth();
  const { categorias } = useCategorias();
  const [pausa, alternarPausa] = usePausa();
  const tienda = [
    ...categoriasDeInicio(categorias).map((c) => ({ a: rutaDeCategoria(c), texto: c.name })),
    { a: '/offers', texto: 'Ofertas' },
    { a: '/catalog', texto: 'Todo el catálogo' },
  ];

  return (
    <footer className="pie sobre-oscuro">
      <div className="pie__columnas">
        <div className="pie__marca">
          <Logo claro />
          <p>Insumos para el campo y control de invernaderos, en un solo lugar.</p>
        </div>
        <Columna titulo="Tienda" enlaces={tienda} doble />
        <Columna titulo="AgriStore" enlaces={AGRISTORE} />
        <Columna titulo={user?.role === 'admin' ? 'Administración' : 'Tu cuenta'} enlaces={user ? deCuenta(user) : VISITANTE} />
      </div>
      <div className="pie__final">
        <span>© {new Date().getFullYear()} AgriStore</span>
        <button type="button" onClick={alternarPausa} aria-pressed={pausa}>
          {pausa ? 'Activar animaciones' : 'Pausar animaciones'}
        </button>
        <button type="button" onClick={configurarCookies}>
          Configurar cookies
        </button>
        <Link to="/terminos">Términos</Link>
        <Link to="/privacidad">Privacidad</Link>
        <Link to="/cookies">Cookies</Link>
      </div>
    </footer>
  );
}

export default Pie;
