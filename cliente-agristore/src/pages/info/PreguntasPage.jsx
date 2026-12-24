import { Link } from 'react-router-dom';
import DatosEstructurados from '../../components/cabeza/DatosEstructurados.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import IndiceSecciones from '../../components/info/IndiceSecciones.jsx';
import Icono from '../../components/ui/Icono.jsx';
import { useContenido } from '../../consultas/contenido';
import { ancla } from '../../lib/ancla';
import { dePreguntas } from '../../lib/datosEstructurados';
import '../../estilos/preguntas.css';

// Los temas salen en el orden de su primera pregunta
function porTema(preguntas) {
  const temas = new Map();
  for (const p of preguntas) {
    const texto = p.tema || 'General';
    const id = ancla(texto);
    if (!temas.has(id)) temas.set(id, { id, texto, lista: [] });
    temas.get(id).lista.push(p);
  }
  return [...temas.values()];
}

function PreguntasPage() {
  const consulta = useContenido('/faqs');
  const temas = porTema(consulta.data ?? []);

  return (
    <>
      {temas.length > 0 && <DatosEstructurados datos={[dePreguntas(consulta.data)]} />}
      <section className="preguntas">
        <div className="preguntas__indice">
          <h1>Preguntas frecuentes</h1>
          {temas.length > 1 && <IndiceSecciones secciones={temas} etiqueta="Temas" />}
        </div>
        <div>
          <Consultado consulta={consulta} vacio="Todavía no publicamos preguntas.">
            {() =>
              temas.map(({ id, texto, lista }, i) => (
                <section key={id} id={id} className="preguntas__tema">
                  <h2>{texto}</h2>
                  {lista.map((p, j) => (
                    <details key={p._id} open={i + j === 0}>
                      <summary>
                        {p.pregunta}
                        <Icono nombre="abajo" tamano={22} />
                      </summary>
                      <p>{p.respuesta}</p>
                    </details>
                  ))}
                </section>
              ))
            }
          </Consultado>
        </div>
      </section>
      <section className="preguntas-contacto">
        <div>
          <h2>¿No está tu pregunta?</h2>
          <p>Escríbenos y te respondemos por correo.</p>
        </div>
        <Link to="/contact" className="boton">
          Escríbenos
        </Link>
      </section>
    </>
  );
}

export default PreguntasPage;
