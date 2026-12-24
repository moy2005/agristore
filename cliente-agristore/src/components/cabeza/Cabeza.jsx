/* eslint-disable react-refresh/only-export-components -- el contexto vive junto a quien lo usa */
import { createContext, useContext, useEffect } from 'react';
import { useMatches } from 'react-router-dom';
import { ponerCabeza } from '../../lib/cabeza';

// Al publicar no hay documento: la cabeza de la página se anota aquí
export const AnotarCabeza = createContext(null);

// Título y etiquetas de una página que depende de sus datos (un producto, una categoría)
function Cabeza(cabeza) {
  useContext(AnotarCabeza)?.(cabeza);
  const clave = JSON.stringify(cabeza);
  useEffect(() => ponerCabeza(JSON.parse(clave)), [clave]);
  return null;
}

// La que declara la ruta en rutas.jsx. Va antes de la página, que puede reemplazarla con la suya
export function CabezaDeRuta() {
  const pagina = useMatches().findLast((m) => m.handle?.titulo);
  return pagina ? <Cabeza {...pagina.handle} ruta={pagina.pathname.replace(/(.)\/+$/, '$1')} /> : null;
}

export default Cabeza;
