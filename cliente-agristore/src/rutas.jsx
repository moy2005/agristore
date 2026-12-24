// Mapa de rutas de la aplicación. Cada página se descarga solo cuando se visita
// (carga diferida), así la primera carga no incluye el panel de administración.
//
// - Públicas: catálogo, carrito y empresa.
// - Acceso: entrar, crear cuenta y recuperar contraseña.
// - /cuenta/*: cliente con sesión (pedidos, dispositivos IoT, perfil).
// - /admin/*: administración.

import { createBrowserRouter, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import Spinner from './components/Spinner.jsx';
import ErrorPage from './pages/estado/ErrorPage.jsx';

const pagina = (cargar) => async () => ({ Component: (await cargar()).default });

const soloCliente = <ProtectedRoute allowedRoles={['cliente']} />;
const soloAdmin = <ProtectedRoute allowedRoles={['admin']} />;

export const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Spinner />,
    children: [
      {
        errorElement: <ErrorPage />,
        children: [
          // Públicas
          { index: true, lazy: pagina(() => import('./pages/inicio/InicioPage.jsx')) },
          { path: 'tu-invernadero', lazy: pagina(() => import('./pages/invernadero/InvernaderoPage.jsx')) },
          { path: 'catalog', lazy: pagina(() => import('./pages/tienda/CatalogoPage.jsx')) },
          { path: 'products/:id', lazy: pagina(() => import('./pages/tienda/ProductoPage.jsx')) },
          { path: 'offers', lazy: pagina(() => import('./pages/tienda/OfertasPage.jsx')) },
          { path: 'cart', lazy: pagina(() => import('./pages/tienda/CarritoPage.jsx')) },
          { path: 'nosotros', lazy: pagina(() => import('./pages/info/NosotrosPage.jsx')) },
          { path: 'contact', lazy: pagina(() => import('./pages/info/ContactoPage.jsx')) },
          { path: 'location', lazy: pagina(() => import('./pages/info/UbicacionPage.jsx')) },
          { path: 'politicas', lazy: pagina(() => import('./pages/info/PoliticasPage.jsx')) },
          { path: 'preguntas-frecuentes', lazy: pagina(() => import('./pages/info/PreguntasPage.jsx')) },
          // Direcciones anteriores que repetían página
          { path: 'about', element: <Navigate to="/nosotros" replace /> },
          { path: 'mapa', element: <Navigate to="/location" replace /> },

          { path: 'access-denied', lazy: pagina(() => import('./pages/estado/AccessDeniedPage.jsx')) },

          // Cliente
          {
            element: soloCliente,
            children: [
              { path: 'checkout', lazy: pagina(() => import('./pages/tienda/PagoPage.jsx')) },
              {
                path: 'cuenta',
                lazy: pagina(() => import('./pages/cuenta/CuentaLayout.jsx')),
                children: [
                  { index: true, lazy: pagina(() => import('./pages/cuenta/DatosPage.jsx')) },
                  { path: 'pedidos', lazy: pagina(() => import('./pages/cuenta/PedidosPage.jsx')) },
                  { path: 'dispositivos', lazy: pagina(() => import('./pages/dispositivos/DispositivosPage.jsx')) },
                ],
              },
              { path: 'cuenta/pedidos/:id', lazy: pagina(() => import('./pages/cuenta/PedidoPage.jsx')) },
              { path: 'cuenta/dispositivos/:macAddress', lazy: pagina(() => import('./pages/dispositivos/PanelPage.jsx')) },
              { path: 'cuenta/dispositivos/:macAddress/historial', lazy: pagina(() => import('./pages/dispositivos/HistorialPage.jsx')) },
            ],
          },

          // Administración
          {
            path: 'admin',
            element: soloAdmin,
            children: [
              { index: true, lazy: pagina(() => import('./pages/admin/ProfilePageAdmin.jsx')) },
              { path: 'pedidos', lazy: pagina(() => import('./pages/admin/ManageOrdersPage.jsx')) },
              { path: 'pedidos/:id', lazy: pagina(() => import('./pages/admin/OrderDetailPage.jsx')) },
              { path: 'reportes', lazy: pagina(() => import('./pages/admin/ReportsPage.jsx')) },
              { path: 'mensajes', lazy: pagina(() => import('./pages/admin/MensajesPage.jsx')) },
              { path: 'productos', lazy: pagina(() => import('./pages/admin/ManageProductsPage.jsx')) },
              { path: 'productos/nuevo', lazy: pagina(() => import('./pages/admin/ProductCreate.jsx')) },
              { path: 'productos/:id/editar', lazy: pagina(() => import('./pages/admin/UpdateProductForm.jsx')) },
              { path: 'usuarios', lazy: pagina(() => import('./pages/admin/UsersManagementPage.jsx')) },
              { path: 'dispositivos', lazy: pagina(() => import('./pages/admin/DispositivosList.jsx')) },
              {
                path: 'empresa',
                lazy: pagina(() => import('./pages/admin/ContenidoLayout.jsx')),
                children: [
                  { index: true, lazy: pagina(() => import('./pages/admin/EmpresaPage.jsx')) },
                  { path: 'mision', lazy: pagina(() => import('./pages/admin/MisionList.jsx')) },
                  { path: 'vision', lazy: pagina(() => import('./pages/admin/VisionList.jsx')) },
                  { path: 'politicas', lazy: pagina(() => import('./pages/admin/politicaList.jsx')) },
                  { path: 'preguntas', lazy: pagina(() => import('./pages/admin/PreguntasFre.jsx')) },
                  { path: 'ubicacion', lazy: pagina(() => import('./pages/admin/UbicacionList.jsx')) },
                  { path: 'redes-sociales', lazy: pagina(() => import('./pages/admin/RedesSocialesList.jsx')) },
                ],
              },
            ],
          },

          { path: '*', lazy: pagina(() => import('./pages/estado/NotFoundPage.jsx')) },
        ],
      },
    ],
  },
  // Entrar, crear cuenta y recuperar: sin menú ni pie
  {
    lazy: pagina(() => import('./components/acceso/AccesoLayout.jsx')),
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Spinner />,
    children: [
      { path: 'login', lazy: pagina(() => import('./pages/acceso/EntrarPage.jsx')) },
      { path: 'register', lazy: pagina(() => import('./pages/acceso/CrearCuentaPage.jsx')) },
      { path: 'forgot-password', lazy: pagina(() => import('./pages/acceso/RecuperarPage.jsx')) },
      { path: 'reset-password/:token', lazy: pagina(() => import('./pages/acceso/ContrasenaNuevaPage.jsx')) },
    ],
  },
]);
