import { ancla } from '../../lib/ancla';
import { formatoFecha } from '../../lib/formato';
import IndiceSecciones from '../info/IndiceSecciones.jsx';
import '../../estilos/politicas.css';

// Página legal: versión corta, índice y secciones [[título, contenido], …]
function DocumentoLegal({ titulo, version, resumen, secciones }) {
  const partes = secciones.map(([texto, contenido]) => ({ id: ancla(texto), texto, contenido }));
  return (
    <section className="politicas politicas--legal">
      <div className="politicas__titulo">
        <h1>{titulo}</h1>
        <p>
          Versión del <time dateTime={version}>{formatoFecha(`${version}T12:00:00-06:00`)}</time>
        </p>
      </div>
      <IndiceSecciones secciones={partes} etiqueta="Secciones" />
      <div className="politicas__textos">
        <p className="politicas__resumen">{resumen}</p>
        {partes.map(({ id, texto, contenido }) => (
          <article key={id} id={id}>
            <h2>{texto}</h2>
            {contenido}
          </article>
        ))}
      </div>
    </section>
  );
}

export default DocumentoLegal;
