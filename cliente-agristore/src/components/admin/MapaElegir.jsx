import { useEffect, useRef, useState } from 'react';
import '../../estilos/mapa.css';

// Mapa para señalar la entrada de la tienda. `punto` solo se usa al abrir: después manda el marcador.
function MapaElegir({ punto, alMover }) {
  const raiz = useRef(null);
  const mapa = useRef(null);
  const inicial = useRef(punto);
  const avisar = useRef(alMover);
  const [fallo, setFallo] = useState(null);
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    avisar.current = alMover;
  }, [alMover]);

  useEffect(() => {
    let montado = true;
    import('../../lib/mapa/mapa.js')
      .then(({ crearMapaParaElegir }) => crearMapaParaElegir(raiz.current, { punto: inicial.current, vigente: () => montado, alMover: (p) => avisar.current(p) }))
      .then((creado) => {
        if (montado) mapa.current = creado;
        else creado?.quitar();
      })
      .catch(() => montado && setFallo('No pudimos cargar el mapa. Revisa tu conexión y recarga la página.'));
    return () => {
      montado = false;
      mapa.current?.quitar();
      mapa.current = null;
    };
  }, []);

  const usarDondeEstoy = () => {
    setBuscando(true);
    setFallo(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBuscando(false);
        mapa.current?.ir({ latitud: coords.latitude, longitud: coords.longitude });
      },
      () => {
        setBuscando(false);
        setFallo('No pudimos saber dónde estás. Acerca el mapa y toca la entrada de tu tienda.');
      },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  };

  return (
    <div>
      <div className="mapa-elegir" ref={raiz} />
      <p className="nota">
        {punto ? 'Mueve el marcador hasta la entrada de tu tienda.' : 'Acerca el mapa y toca la entrada de tu tienda.'}{' '}
        {'geolocation' in navigator && (
          <button type="button" className="enlace" onClick={usarDondeEstoy} disabled={buscando}>
            {buscando ? 'Buscando…' : 'Usar donde estoy ahora'}
          </button>
        )}
      </p>
      {fallo && (
        <p className="nota-error" role="alert">
          {fallo}
        </p>
      )}
    </div>
  );
}

export default MapaElegir;
