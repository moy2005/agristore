import { NavLink, useLocation } from 'react-router-dom';
import { usePestanaVisible } from '../../hooks/usePestanaVisible';
import Encabezado from './Encabezado.jsx';

const PARTES = [
  ['/admin/contenido', 'Nosotros'],
  ['/admin/contenido/preguntas', 'Preguntas'],
  ['/admin/contenido/politicas', 'Políticas'],
  ['/admin/contenido/ubicacion', 'Ubicación'],
  ['/admin/contenido/redes', 'Redes'],
  ['/admin/contenido/legales', 'Datos legales'],
];

// Título y partes del contenido. `children` es el botón de la que se está viendo
function EncabezadoContenido({ children }) {
  const barra = usePestanaVisible(useLocation().pathname);
  return (
    <>
      <Encabezado titulo="Contenido" nota="Los textos que se leen en la tienda">
        {children}
      </Encabezado>
      <nav className="pestanas pestanas--contenido" aria-label="Partes del contenido" ref={barra}>
        {PARTES.map(([a, texto]) => (
          <NavLink key={a} to={a} end>
            {texto}
          </NavLink>
        ))}
      </nav>
    </>
  );
}

export default EncabezadoContenido;
