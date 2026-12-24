import { hydrate } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { createBrowserRouter, matchRoutes, RouterProvider } from 'react-router-dom';
import './estilos/base.css';
import App from './App.jsx';
import { consultas } from './consultas/cliente.js';
import { rutas } from './rutas.jsx';

const raiz = document.getElementById('root');

const aplicacion = (alActivar) => (
  <StrictMode>
    <App alActivar={alActivar}>
      <RouterProvider router={createBrowserRouter(rutas)} />
    </App>
  </StrictMode>
);

// La página publicada ya trae su contenido y sus datos (publicar/). Antes de activarla se descarga
// su código, para que lo primero que dibuje React sea igual a lo que ya se ve.
async function activar() {
  await Promise.all(
    matchRoutes(rutas, window.location).map(async ({ route }) => {
      if (!route.lazy) return;
      Object.assign(route, await route.lazy());
      delete route.lazy;
    }),
  );
  hydrateRoot(raiz, aplicacion(true));
}

const dibujar = () => {
  raiz.textContent = '';
  createRoot(raiz).render(aplicacion(false));
};

const datos = document.getElementById('datos');
if (datos) hydrate(consultas, JSON.parse(datos.textContent));

const aqui = window.location.pathname.replace(/(.)\/+$/, '$1');
// El catálogo se publica sin filtros: con ellos en la dirección, lo escrito no es lo que se pidió
const conFiltros = aqui.startsWith('/catalog') && window.location.search !== '';
if (raiz.dataset.pagina === aqui && !conFiltros) activar().catch(dibujar);
else dibujar();
