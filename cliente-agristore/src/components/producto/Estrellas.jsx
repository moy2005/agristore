const ESTRELLA = 'M12 2.6l2.9 6 6.6.9-4.8 4.5 1.2 6.5L12 17.3l-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z';

// Calificación de 0 a 5, con fracciones: las estrellas llenas se recortan al ancho que toca
function Estrellas({ valor, tamano = 20 }) {
  const fila = (color) => (
    <svg width={tamano * 5} height={tamano} viewBox="0 0 120 24" fill={color} aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={ESTRELLA} transform={`translate(${i * 24})`} />
      ))}
    </svg>
  );
  return (
    <span className="estrellas" role="img" aria-label={`${valor} de 5 estrellas`}>
      {fila('#c3d2c8')}
      <span style={{ width: `${(valor / 5) * 100}%` }}>{fila('#1c7c3f')}</span>
    </span>
  );
}

export default Estrellas;
