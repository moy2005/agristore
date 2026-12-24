// Dibuja una página pública como texto HTML, con sus datos ya puestos. Se compila y se usa solo
// al publicar (publicar/plugin.js); no llega al navegador.
import { dehydrate } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router-dom';
import App from '../src/App.jsx';
import { AnotarCabeza } from '../src/components/cabeza/Cabeza.jsx';
import { consultas } from '../src/consultas/cliente.js';
import { rutas } from '../src/rutas.jsx';

export { default as entradaPrevia } from '../src/pages/inicio/entradaPrevia.js?raw';
export { etiquetas, tituloCompleto } from '../src/lib/cabeza.js';
export { conProductos } from '../src/lib/categorias.js';
export { rutaDeCategoria, rutaDeProducto } from '../src/lib/direcciones.js';

const PASADAS = 5; // una página que pide datos a partir de otros datos necesita más de una

// Lista plana de rutas: [{ ruta: '/catalog', titulo, publica, sinIndexar, hacia }]
const aplanar = (lista, base) =>
  lista.flatMap(({ path, children, handle }) => {
    const ruta = path ? `${base}/${path}` : base;
    return children ? aplanar(children, ruta) : [{ ...handle, ruta: ruta || '/' }];
  });
export const listaDeRutas = () => aplanar(rutas, '');

const { query, dataRoutes } = createStaticHandler(rutas);

export async function dibujarPagina(ruta) {
  const contexto = await query(new Request(new URL(ruta, 'http://localhost')));
  if (contexto instanceof Response) throw new Error(`${ruta} redirige a ${contexto.headers.get('Location')}`);
  const enrutador = createStaticRouter(dataRoutes, contexto);

  for (let pasada = 0; pasada < PASADAS; pasada += 1) {
    let cabeza;
    const anotar = (valor) => {
      cabeza = valor;
    };
    const html = renderToString(
      <StrictMode>
        <App alActivar>
          <AnotarCabeza value={anotar}>
            <StaticRouterProvider router={enrutador} context={contexto} hydrate={false} />
          </AnotarCabeza>
        </App>
      </StrictMode>,
    );
    // Dibujar deja apuntadas las consultas que hicieron falta: se resuelven y se vuelve a dibujar
    const faltan = consultas.getQueryCache().findAll({ predicate: (c) => c.state.status === 'pending' && c.options.enabled !== false });
    if (faltan.length === 0) {
      const archivos = contexto.matches.map((m) => m.route.handle?.archivo).filter(Boolean);
      const datos = dehydrate(consultas);
      consultas.clear(); // sus relojes de limpieza no dejarían terminar al proceso
      return { html, cabeza, archivos, datos };
    }
    await Promise.all(faltan.map((c) => c.fetch()));
  }
  throw new Error(`${ruta} no termina de pedir datos`);
}
