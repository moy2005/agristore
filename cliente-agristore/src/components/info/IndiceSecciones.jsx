import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import '../../estilos/info.css';

// Índice de una página larga: marca la sección que se está leyendo. Se monta cuando las
// secciones ya existen, así un enlace como /politicas#privacidad llega a su lugar.
function IndiceSecciones({ secciones, etiqueta }) {
  const [actual, setActual] = useState(secciones[0].id);
  const tira = useRef(null);
  const ids = secciones.map((s) => s.id).join();

  useEffect(() => {
    const elementos = ids.split(',').map((id) => document.getElementById(id));
    const pedida = decodeURIComponent(window.location.hash.slice(1));
    elementos.find((e) => e?.id === pedida)?.scrollIntoView();

    // Se marca la primera sección que toca la franja de lectura (la mitad de arriba de la pantalla)
    const visibles = new Set();
    const vigia = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => visibles[e.isIntersecting ? 'add' : 'delete'](e.target));
        const primera = elementos.find((e) => visibles.has(e));
        if (primera) setActual(primera.id);
      },
      { rootMargin: '-12% 0px -50%' },
    );
    elementos.forEach((e) => e && vigia.observe(e));
    return () => vigia.disconnect();
  }, [ids]);

  // En el celular el índice es una tira: la opción marcada se mantiene a la vista
  useEffect(() => {
    const marcada = tira.current.querySelector('[aria-current]');
    tira.current.scrollTo({ left: marcada.offsetLeft - tira.current.offsetLeft - 20, behavior: 'smooth' });
  }, [actual]);

  return (
    <nav className="indice" ref={tira} aria-label={etiqueta}>
      {secciones.map(({ id, texto }) => (
        <Link key={id} to={{ hash: id }} aria-current={id === actual ? 'true' : undefined} onClick={() => setActual(id)}>
          {texto}
        </Link>
      ))}
    </nav>
  );
}

export default IndiceSecciones;
