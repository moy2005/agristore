import { Link } from 'react-router-dom';
import '../../estilos/paginas.css';

// 1 2 3 … 6: siempre la primera, la última y las vecinas de la actual
const visibles = (actual, ultima) => {
  const numeros = new Set([1, ultima, actual - 1, actual, actual + 1]);
  if (actual === 1) numeros.add(3);
  if (actual === ultima) numeros.add(ultima - 2);
  const orden = [...numeros].filter((n) => n >= 1 && n <= ultima).sort((a, b) => a - b);
  // Un solo número escondido se escribe: ocupa lo mismo que los puntos
  return orden.flatMap((n, i) => {
    const salto = n - (orden[i - 1] ?? 0);
    if (salto === 2) return [n - 1, n];
    return salto > 2 ? [`salto-${n}`, n] : [n];
  });
};

// `enlace(n)` devuelve el destino de cada página: son enlaces reales, se pueden abrir en otra pestaña
function Paginas({ actual, ultima, enlace }) {
  if (ultima <= 1) return null;
  return (
    <nav className="paginas" aria-label="Páginas">
      {actual > 1 && (
        <Link to={enlace(actual - 1)} rel="prev">
          Anterior
        </Link>
      )}
      <ol>
        {visibles(actual, ultima).map((n) => (
          <li key={n}>
            {typeof n === 'string' ? (
              <span aria-hidden="true">…</span>
            ) : (
              <Link to={enlace(n)} aria-label={`Página ${n}`} aria-current={n === actual ? 'page' : undefined}>
                {n}
              </Link>
            )}
          </li>
        ))}
      </ol>
      {actual < ultima && (
        <Link to={enlace(actual + 1)} rel="next">
          Siguiente
        </Link>
      )}
    </nav>
  );
}

export default Paginas;
