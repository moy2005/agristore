import '../../estilos/segmento.css';

// Elegir una vista entre pocas. `opciones`: [[valor, texto], …]
const Segmento = ({ etiqueta, opciones, valor, alCambiar }) => (
  <div className="segmento" role="group" aria-label={etiqueta}>
    {opciones.map(([clave, texto]) => (
      <button key={clave} type="button" aria-pressed={clave === valor} onClick={() => alCambiar(clave)}>
        {texto}
      </button>
    ))}
  </div>
);

export default Segmento;
