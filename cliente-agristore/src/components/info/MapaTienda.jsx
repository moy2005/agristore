import { useEffect, useRef } from 'react';

// Mapa con los colores de AgriStore. La librería se descarga aparte, solo en esta página.
// Si no se puede dibujar queda el fondo verde: la dirección y «Cómo llegar» no dependen de él.
function MapaTienda({ latitud, longitud }) {
  const raiz = useRef(null);

  useEffect(() => {
    let mapa;
    let montado = true;
    import('../../lib/mapa/mapa.js')
      .then(({ crearMapa }) => crearMapa(raiz.current, { latitud, longitud, vigente: () => montado }))
      .then((creado) => {
        mapa = creado;
        if (!montado) mapa?.remove();
      })
      .catch(() => {});
    return () => {
      montado = false;
      mapa?.remove();
    };
  }, [latitud, longitud]);

  return <div className="ubicacion__mapa" ref={raiz} />;
}

export default MapaTienda;
