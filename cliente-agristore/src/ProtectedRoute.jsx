/* eslint-disable react/prop-types -- los tipos de props llegan con TypeScript (fase 13) */
// Este componente es una ruta protegida en React, utilizada para restringir el acceso a ciertas rutas según la autenticación del usuario.
// Si el usuario no está autenticado, será redirigido a la página de inicio de sesión.
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Spinner from './components/Spinner';

function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();


  if (loading) {
    return <Spinner />;
  }

  if (!isAuthenticated) {
    // Después de iniciar sesión se vuelve a la página que se pidió
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!user || !user.role || !allowedRoles.includes(user.role)) {
    return <Navigate to="/access-denied" />;
  }

  return <Outlet />;
}

export default ProtectedRoute;

