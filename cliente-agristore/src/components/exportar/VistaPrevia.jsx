import { memo, useEffect, useMemo, useState } from 'react';
import { logoEnPng } from '../../lib/exportar/excel';
import { prepararFotos } from '../../lib/exportar/fotos';
import { armarLibro } from '../../lib/exportar/hojas';
import { POR_HOJA } from '../../lib/exportar/medidas';
import { plural } from '../../lib/reportes/textos';
import MiniHoja from './MiniHoja.jsx';
import { armarPaginas } from './paginas.jsx';
import { Pagina } from './piezas.jsx';

const SIN_FOTOS = {};

// Las páginas o las hojas tal como van a salir
function VistaPrevia({ formato, datos, analisis, incluye }) {
  const [fotos, setFotos] = useState(SIN_FOTOS);

  useEffect(() => {
    let vigente = true;
    prepararFotos(analisis.vendidos.slice(0, POR_HOJA)).then((listas) => vigente && setFotos(listas));
    return () => {
      vigente = false;
    };
  }, [analisis]);

  const piezas = useMemo(() => {
    const comun = { datos, analisis, incluye, fotos };
    return formato === 'pdf'
      ? armarPaginas(comun).map(({ nombre, contenido }) => ({ nombre, dibujo: <Pagina>{contenido}</Pagina> }))
      : armarLibro({ ...comun, logo: logoEnPng() }).hojas.map((hoja) => ({ nombre: hoja.nombre, dibujo: <MiniHoja hoja={hoja} /> }));
  }, [formato, datos, analisis, incluye, fotos]);

  const cuantas = formato === 'pdf' ? plural(piezas.length, 'página', 'páginas') : plural(piezas.length, 'hoja', 'hojas');
  return (
    <div className="exportar__vista">
      <p role="status">{piezas.length === 1 ? `Así queda la única ${cuantas.slice(2)}` : `Así quedan las ${cuantas}`}</p>
      <div className="exportar__hojas" data-formato={formato} aria-hidden="true">
        {piezas.map(({ nombre, dibujo }) => (
          <figure key={nombre}>
            {dibujo}
            <figcaption>{nombre}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

export default memo(VistaPrevia);
