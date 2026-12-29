// Mapa de rutas de la aplicación. Cada página se descarga solo cuando se visita
// (carga diferida), así la primera carga no incluye el panel de administración.
//
// - Públicas: catálogo, carrito y empresa.
// - Acceso: entrar, crear cuenta y recuperar contraseña.
// - /cuenta/*: cliente con sesión (pedidos, dispositivos IoT, perfil).
// - /admin/*: administración.
//
// Cada ruta lleva en `handle` su título (CabezaDeRuta lo pone) y si la ven los buscadores:
// `publica` se genera como HTML al publicar y entra en el mapa del sitio; `privada`, ninguna de las dos.
// Las páginas que dependen de datos completan el título con <Cabeza>.

import { Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import Spinner from './components/Spinner.jsx';
import ErrorPage from './pages/estado/ErrorPage.jsx';

const modulos = import.meta.glob(['./pages/**/*Page.jsx', './**/*Layout.jsx', '!./components/Layout.jsx', '!./pages/estado/ErrorPage.jsx']);

// Carga diferida de un archivo. `archivo` le dice a la publicación qué estilos necesita la página
const pagina = (archivo, handle) => ({
  lazy: async () => ({ Component: (await modulos[archivo]()).default }),
  handle: { ...handle, archivo },
});
const publica = (titulo, descripcion) => ({ titulo, descripcion, publica: true });
const privada = (titulo) => ({ titulo, sinIndexar: true });
const admin = (titulo) => privada(`${titulo}, administración`);
const redirigir = (hacia) => ({ element: <Navigate to={hacia} replace />, handle: { hacia } });

const soloCliente = <ProtectedRoute allowedRoles={['cliente']} />;
const soloAdmin = <ProtectedRoute allowedRoles={['admin']} />;

export const rutas = [
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Spinner />,
    children: [
      {
        errorElement: <ErrorPage />,
        children: [
          // Públicas
          { index: true, ...pagina('./pages/inicio/InicioPage.jsx', publica('AgriStore: insumos agrícolas y control de invernaderos', 'Semillas, fertilizantes, riego y sustratos, y el equipo para controlar tu invernadero desde el celular. Envío gratis desde $1,500.')) },
          { path: 'tu-invernadero', ...pagina('./pages/invernadero/InvernaderoPage.jsx', publica('Controla tu invernadero desde el celular', 'Mira la temperatura y la humedad de tu invernadero y mueve el riego, los ventiladores y la ventana desde el celular con el kit AgriStore.')) },
          { path: 'catalog', ...pagina('./pages/tienda/CatalogoPage.jsx', publica('Catálogo')) },
          { path: 'catalog/:categoria', ...pagina('./pages/tienda/CatalogoPage.jsx', { titulo: 'Catálogo' }) },
          { path: 'products/:id', ...pagina('./pages/tienda/ProductoPage.jsx', { titulo: 'Producto' }) },
          { path: 'offers', ...pagina('./pages/tienda/OfertasPage.jsx', publica('Ofertas', 'Insumos agrícolas con precio rebajado por tiempo limitado. Cada oferta dice hasta qué día vale.')) },
          { path: 'cart', ...pagina('./pages/tienda/CarritoPage.jsx', privada('Tu carrito')) },
          { path: 'nosotros', ...pagina('./pages/info/NosotrosPage.jsx', publica('Nosotros', 'Qué hace AgriStore y cómo trabaja: insumos para el campo con su ficha técnica a la vista y equipo para controlar tu invernadero.')) },
          { path: 'contact', ...pagina('./pages/info/ContactoPage.jsx', publica('Contacto', 'Escríbenos sobre un producto, un pedido o tu invernadero. Te respondemos por correo.')) },
          { path: 'location', ...pagina('./pages/info/UbicacionPage.jsx', publica('Ubicación', 'Dónde está AgriStore y cómo comprar en línea para recibir tu pedido en tu domicilio.')) },
          { path: 'politicas', ...pagina('./pages/info/PoliticasPage.jsx', publica('Políticas de la tienda', 'Cuánto cuesta el envío, cómo cancelar un pedido y qué pasa después. Cada política empieza con su versión corta.')) },
          { path: 'terminos', ...pagina('./pages/legal/TerminosPage.jsx', publica('Términos y condiciones', 'Precios, pedidos, envíos, cancelaciones y devoluciones en AgriStore, y quién responde por la tienda.')) },
          { path: 'privacidad', ...pagina('./pages/legal/PrivacidadPage.jsx', publica('Aviso de privacidad', 'Qué datos usa AgriStore, para qué, cuánto tiempo los guarda y cómo verlos, corregirlos o cancelarlos.')) },
          { path: 'cookies', ...pagina('./pages/legal/CookiesPage.jsx', publica('Política de cookies', 'Las cookies necesarias para tu sesión, cómo contamos visitas solo con tu permiso y cómo cambiar tu elección.')) },
          { path: 'preguntas-frecuentes', ...pagina('./pages/info/PreguntasPage.jsx', publica('Preguntas frecuentes', 'Respuestas sobre envíos, cancelaciones, tu cuenta y el control de tu invernadero desde el celular.')) },
          // Direcciones anteriores que repetían página
          { path: 'about', ...redirigir('/nosotros') },
          { path: 'mapa', ...redirigir('/location') },

          { path: 'access-denied', ...pagina('./pages/estado/AccessDeniedPage.jsx', privada('Sin acceso')) },

          // Cliente
          {
            element: soloCliente,
            children: [
              { path: 'checkout', ...pagina('./pages/tienda/PagoPage.jsx', privada('Finalizar compra')) },
              {
                path: 'cuenta',
                ...pagina('./pages/cuenta/CuentaLayout.jsx'),
                children: [
                  { index: true, ...pagina('./pages/cuenta/DatosPage.jsx', privada('Mis datos')) },
                  { path: 'pedidos', ...pagina('./pages/cuenta/PedidosPage.jsx', privada('Mis pedidos')) },
                  { path: 'dispositivos', ...pagina('./pages/dispositivos/DispositivosPage.jsx', privada('Mis dispositivos')) },
                ],
              },
              { path: 'cuenta/pedidos/:id', ...pagina('./pages/cuenta/PedidoPage.jsx', privada('Pedido')) },
              { path: 'cuenta/dispositivos/:macAddress', ...pagina('./pages/dispositivos/PanelPage.jsx', privada('Invernadero')) },
              { path: 'cuenta/dispositivos/:macAddress/historial', ...pagina('./pages/dispositivos/HistorialPage.jsx', privada('Historial del invernadero')) },
            ],
          },

          { path: '*', ...pagina('./pages/estado/NotFoundPage.jsx', privada('Página no encontrada')) },
        ],
      },
    ],
  },
  // Administración: con su propio menú
  {
    path: 'admin',
    element: soloAdmin,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Spinner />,
    children: [
      {
        ...pagina('./components/admin/AdminLayout.jsx'),
        children: [
          {
            errorElement: <ErrorPage />,
            children: [
              { index: true, ...pagina('./pages/admin/InicioPage.jsx', admin('Inicio')) },
              { path: 'reportes', ...pagina('./pages/admin/ReportesPage.jsx', admin('Reportes')) },
              { path: 'pedidos', ...pagina('./pages/admin/PedidosPage.jsx', admin('Pedidos')) },
              { path: 'pedidos/:id', ...pagina('./pages/admin/PedidoPage.jsx', admin('Pedido')) },
              { path: 'productos', ...pagina('./pages/admin/ProductosPage.jsx', admin('Productos')) },
              { path: 'productos/nuevo', ...pagina('./pages/admin/ProductoPage.jsx', admin('Producto')) },
              { path: 'productos/:id', ...pagina('./pages/admin/ProductoPage.jsx', admin('Producto')) },
              { path: 'categorias', ...pagina('./pages/admin/CategoriasPage.jsx', admin('Categorías')) },
              { path: 'categorias/nueva', ...pagina('./pages/admin/CategoriaPage.jsx', admin('Categoría')) },
              { path: 'categorias/:id', ...pagina('./pages/admin/CategoriaPage.jsx', admin('Categoría')) },
              { path: 'usuarios', ...pagina('./pages/admin/UsuariosPage.jsx', admin('Usuarios')) },
              { path: 'usuarios/:id', ...pagina('./pages/admin/UsuarioPage.jsx', admin('Usuario')) },
              { path: 'dispositivos', ...pagina('./pages/admin/DispositivosPage.jsx', admin('Dispositivos')) },
              { path: 'dispositivos/:macAddress', ...pagina('./pages/dispositivos/PanelPage.jsx', privada('Invernadero')) },
              { path: 'dispositivos/:macAddress/historial', ...pagina('./pages/dispositivos/HistorialPage.jsx', privada('Historial del invernadero')) },
              { path: 'mensajes', ...pagina('./pages/admin/MensajesPage.jsx', admin('Mensajes')) },
              { path: 'contenido', ...pagina('./pages/admin/contenido/NosotrosPage.jsx', admin('Misión y visión')) },
              { path: 'contenido/preguntas', ...pagina('./pages/admin/contenido/PreguntasPage.jsx', admin('Preguntas frecuentes')) },
              { path: 'contenido/politicas', ...pagina('./pages/admin/contenido/PoliticasPage.jsx', admin('Políticas')) },
              { path: 'contenido/politicas/nueva', ...pagina('./pages/admin/contenido/PoliticaPage.jsx', admin('Política')) },
              { path: 'contenido/politicas/:id', ...pagina('./pages/admin/contenido/PoliticaPage.jsx', admin('Política')) },
              { path: 'contenido/ubicacion', ...pagina('./pages/admin/contenido/UbicacionPage.jsx', admin('Ubicación')) },
              { path: 'contenido/legales', ...pagina('./pages/admin/contenido/DatosLegalesPage.jsx', admin('Datos legales')) },
              { path: 'contenido/redes', ...pagina('./pages/admin/contenido/RedesPage.jsx', admin('Redes sociales')) },
              { path: 'datos', ...pagina('./pages/admin/DatosPage.jsx', admin('Mis datos')) },
              { path: '*', ...pagina('./pages/estado/NotFoundPage.jsx', privada('Página no encontrada')) },
            ],
          },
        ],
      },
    ],
  },
  // Entrar, crear cuenta y recuperar: sin menú ni pie
  {
    ...pagina('./components/acceso/AccesoLayout.jsx'),
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <Spinner />,
    children: [
      { path: 'login', ...pagina('./pages/acceso/EntrarPage.jsx', privada('Entrar')) },
      { path: 'register', ...pagina('./pages/acceso/CrearCuentaPage.jsx', privada('Crear cuenta')) },
      { path: 'forgot-password', ...pagina('./pages/acceso/RecuperarPage.jsx', privada('Recupera tu contraseña')) },
      { path: 'reset-password/:token', ...pagina('./pages/acceso/ContrasenaNuevaPage.jsx', privada('Contraseña nueva')) },
    ],
  },
];
