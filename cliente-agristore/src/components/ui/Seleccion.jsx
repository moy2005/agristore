import { useId } from 'react';
import '../../estilos/campo-texto.css';

// Lista para elegir, con la misma caja que CampoTexto. `opciones`: [[valor, texto], …]
function Seleccion({ etiqueta, error, ayuda, opciones, ...props }) {
  const id = useId();
  return (
    <div className="campo-texto" data-error={Boolean(error) || undefined}>
      <label htmlFor={id}>{etiqueta}</label>
      <div className="campo-texto__caja">
        <select id={id} aria-invalid={Boolean(error)} aria-describedby={error || ayuda ? `${id}-nota` : undefined} {...props}>
          {opciones.map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
      </div>
      {(error || ayuda) && (
        <p id={`${id}-nota`} className="campo-texto__nota" role={error ? 'alert' : undefined}>
          {error || ayuda}
        </p>
      )}
    </div>
  );
}

export default Seleccion;
