import '../../estilos/interruptor.css';

// Interruptor de sí o no. Con `children`, el texto queda a la izquierda y también lo cambia.
function Interruptor({ activo, alCambiar, children, ...props }) {
  const boton = (
    <button type="button" role="switch" className="interruptor" aria-checked={activo} onClick={() => alCambiar(!activo)} {...props} />
  );
  if (!children) return boton;
  return (
    <label className="linea-interruptor">
      <span>{children}</span>
      {boton}
    </label>
  );
}

export default Interruptor;
