import { useId, useState } from 'react';
import '../../estilos/campo-texto.css';

// Campo de formulario con su etiqueta, ayuda y error. Las contraseñas se pueden mostrar.
// Con `filas` es un campo de varias líneas. `mal` lo marca sin texto propio, cuando el aviso está en otro lugar.
// `accion` es un botón propio dentro de la caja. El resto de propiedades van al input (incluidas las de register de react-hook-form).
function CampoTexto({ etiqueta, error, mal = Boolean(error), ayuda, opcional, filas, type = 'text', accion, children, ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const esContrasena = type === 'password';
  const Campo = filas ? 'textarea' : 'input';

  return (
    <div className="campo-texto" data-error={mal || undefined}>
      <label htmlFor={id}>
        {etiqueta}
        {opcional && <small> (opcional)</small>}
      </label>
      <div className="campo-texto__caja">
        <Campo
          id={id}
          {...(filas ? { rows: filas } : { type: esContrasena && visible ? 'text' : type })}
          aria-invalid={mal}
          aria-describedby={error || ayuda ? `${id}-nota` : undefined}
          {...(esContrasena && { autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false })}
          {...props}
        />
        {esContrasena && (
          <button type="button" onClick={() => setVisible(!visible)} aria-controls={id} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
            {visible ? 'Ocultar' : 'Mostrar'}
          </button>
        )}
        {accion}
      </div>
      {(error || ayuda) && (
        <p id={`${id}-nota`} className="campo-texto__nota" role={error ? 'alert' : undefined}>
          {error || ayuda}
        </p>
      )}
      {children}
    </div>
  );
}

export default CampoTexto;
