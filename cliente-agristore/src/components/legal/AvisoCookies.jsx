import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cerrarConfiguracion, configurarCookies, elegirCookies, useCookies } from '../../lib/cookies';
import { cargarCloudflare, quitarCloudflare } from '../../lib/medicion';
import Dialogo from '../ui/Dialogo.jsx';
import Interruptor from '../ui/Interruptor.jsx';
import '../../estilos/cookies.css';

function Configurar({ eleccion }) {
  const [medicion, setMedicion] = useState(eleccion === true);
  return (
    <Dialogo titulo="Configurar cookies" clase="configurar-cookies" alCerrar={cerrarConfiguracion}>
      {(cerrar) => (
        <>
          <div>
            <h3>Necesarias</h3>
            <p>Mantienen abierta tu sesión y guardan tu carrito y tus preferencias.</p>
            <b>Siempre activas</b>
          </div>
          <div>
            <h3 id="contar-visitas">Contar visitas</h3>
            <p id="contar-visitas-nota">Qué páginas se ven y cuántas veces se agrega algo al carrito, sin guardar quién fue.</p>
            <Interruptor activo={medicion} alCambiar={setMedicion} aria-labelledby="contar-visitas" aria-describedby="contar-visitas-nota" />
          </div>
          <div className="dialogo__acciones">
            <button type="button" className="boton-contorno boton-contorno--grande" onClick={cerrar}>
              Cancelar
            </button>
            <button
              type="button"
              className="boton"
              onClick={() => {
                elegirCookies(medicion);
                cerrar();
              }}
            >
              Guardar
            </button>
          </div>
        </>
      )}
    </Dialogo>
  );
}

// El aviso desaparece con el botón que se pulsó: el foco pasa a la página
const responder = (medicion) => {
  elegirCookies(medicion);
  document.getElementById('contenido')?.focus({ preventScroll: true });
};

// Pregunta una vez si se puede medir la visita. Las tres respuestas pesan lo mismo y, sin
// respuesta, no se mide. Se vuelve a abrir desde el pie.
function AvisoCookies() {
  const { eleccion, configurando } = useCookies();

  useEffect(() => {
    if (eleccion) cargarCloudflare();
    else if (eleccion === false) quitarCloudflare();
  }, [eleccion]);

  return (
    <>
      {eleccion === null && !configurando && (
        <section className="aviso-cookies" aria-label="Cookies">
          <p>
            <b>¿Podemos contar tu visita?</b> Nos dice qué productos interesan, sin saber quién eres. <Link to="/cookies">Qué usamos</Link>
          </p>
          <div>
            <button type="button" className="boton-contorno" onClick={() => responder(true)}>
              Aceptar
            </button>
            <button type="button" className="boton-contorno" onClick={() => responder(false)}>
              Rechazar
            </button>
            <button type="button" className="boton-contorno" onClick={configurarCookies}>
              Configurar
            </button>
          </div>
        </section>
      )}
      {configurando && <Configurar eleccion={eleccion} />}
    </>
  );
}

export default AvisoCookies;
