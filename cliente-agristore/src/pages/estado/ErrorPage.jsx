import { lazy, Suspense } from 'react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';
import { FaExclamationTriangle } from 'react-icons/fa';
import '../../styles/tienda.css';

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

  const versionNueva = /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(
    String(error?.message ?? ''),
  );

  return (
    <section className="tienda-pagina">
      <div className="tienda-vacio" role="alert">
        <FaExclamationTriangle aria-hidden="true" />
        <h1>{versionNueva ? 'Hay una versión nueva del sitio' : 'Algo salió mal'}</h1>
        <p>
          {versionNueva
            ? 'Recarga la página para continuar.'
            : 'No pudimos mostrar esta página. Recárgala o vuelve al inicio.'}
        </p>
        <button type="button" className="tienda-boton" onClick={() => window.location.reload()}>
          Recargar
        </button>{' '}
        <Link to="/" className="tienda-boton tienda-boton--secundario">Ir al inicio</Link>
      </div>
    </section>
  );
}

export default ErrorPage;
