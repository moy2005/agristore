import { lazy, Suspense } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import Cabeza from '../../components/cabeza/Cabeza.jsx';
import '../../estilos/estado.css';

const NotFoundPage = lazy(() => import('./NotFoundPage'));

// Error inesperado al cargar o mostrar una página. Tras publicar una versión nueva,
// los archivos de la anterior dejan de existir: recargar la página lo resuelve.
function ErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <Suspense fallback={null}>
        <NotFoundPage />
      </Suspense>
    );
  }

  const versionNueva = /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(String(error?.message ?? ''));

  return (
    <section className="perdida">
      <Cabeza titulo="No pudimos mostrar la página" sinIndexar />
      <div className="perdida__foto" />
      <div role="alert">
        <h1>{versionNueva ? 'Hay una versión nueva del sitio' : 'Algo salió mal'}</h1>
        <p>{versionNueva ? 'Recarga la página para continuar.' : 'No pudimos mostrar esta página. Recárgala o vuelve al inicio.'}</p>
        <div className="perdida__acciones">
          <button type="button" className="boton" onClick={() => window.location.reload()}>
            Recargar
          </button>
          {/* Sin el enrutador, para empezar de cero */}
          <a href="/" className="enlace">
            Ir al inicio
          </a>
        </div>
      </div>
    </section>
  );
}

export default ErrorPage;
