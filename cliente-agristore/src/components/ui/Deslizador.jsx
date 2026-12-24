import '../../estilos/deslizador.css';

// Barra de 0 a 100. `texto` es lo que lee un lector de pantalla en lugar del número.
function Deslizador({ valor, alMover, texto, grande = false, paso = 10, ...props }) {
  return (
    <input
      type="range"
      className={grande ? 'deslizador deslizador--grande' : 'deslizador'}
      min="0"
      max="100"
      step={paso}
      value={valor}
      style={{ '--valor': `${valor}%` }}
      aria-valuetext={texto}
      onChange={(e) => alMover(Number(e.target.value))}
      {...props}
    />
  );
}

export default Deslizador;
