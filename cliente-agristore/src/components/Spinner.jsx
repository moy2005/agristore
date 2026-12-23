import { Brote } from './marca/Logo.jsx';

// Espera de una página. Aparece solo si tarda, para no parpadear en conexiones rápidas
function Spinner() {
  const oscuro = ['/', '/tu-invernadero'].includes(window.location.pathname);
  return (
    <div className={oscuro ? 'cargando cargando--oscuro' : 'cargando'} role="status">
      <Brote claro={oscuro} />
      <span className="solo-lectores">Cargando</span>
    </div>
  );
}

export default Spinner;
