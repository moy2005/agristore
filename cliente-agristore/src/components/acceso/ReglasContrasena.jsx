import { REGLAS } from '../../lib/contrasena';

// Lo que pide la contraseña: cada punto se marca mientras se escribe
function ReglasContrasena({ contrasena = '' }) {
  return (
    <ul className="reglas" aria-label="La contraseña necesita">
      {REGLAS.map(([texto, cumple]) => {
        const listo = cumple(contrasena);
        return (
          <li key={texto} data-listo={listo || undefined}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {listo ? <path d="M3 8.5 6.5 12 13 4.5" /> : <circle cx="8" cy="8" r="4.6" />}
            </svg>
            {texto}
            {listo && <span className="solo-lectores">, listo</span>}
          </li>
        );
      })}
    </ul>
  );
}

export default ReglasContrasena;
