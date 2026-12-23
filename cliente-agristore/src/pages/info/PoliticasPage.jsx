import Consultado from '../../components/info/Consultado.jsx';
import IndiceSecciones from '../../components/info/IndiceSecciones.jsx';
import TextoConFormato from '../../components/info/TextoConFormato.jsx';
import { useContenido } from '../../consultas/contenido';
import { ancla } from '../../lib/ancla';
import { formatoFecha } from '../../lib/formato';
import '../../estilos/politicas.css';

function PoliticasPage() {
  const consulta = useContenido('/politicas');
  const politicas = (consulta.data ?? []).map((p) => ({ ...p, id: ancla(p.title), texto: p.title }));

  return (
    <section className="politicas">
      <div className="politicas__titulo">
        <h1>Políticas</h1>
        {politicas.some((p) => p.resumen) && <p>Cada una empieza con su versión corta.</p>}
      </div>
      {politicas.length > 1 && <IndiceSecciones secciones={politicas} etiqueta="Políticas" />}
      <div className="politicas__textos">
        <Consultado consulta={consulta} vacio="Todavía no publicamos las políticas.">
          {() =>
            politicas.map((p) => (
              <article key={p.id} id={p.id}>
                <h2>{p.title}</h2>
                <p className="politicas__fecha">
                  Actualizada el <time dateTime={p.updatedAt}>{formatoFecha(p.updatedAt)}</time>
                </p>
                {p.resumen && <p className="politicas__resumen">{p.resumen}</p>}
                <TextoConFormato>{p.description}</TextoConFormato>
              </article>
            ))
          }
        </Consultado>
      </div>
    </section>
  );
}

export default PoliticasPage;
