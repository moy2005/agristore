// Enlaces de la cabecera y del menú del celular
export const PUBLICOS = [
  { a: '/catalog', texto: 'Catálogo', incluye: ['/products/', '/offers'] },
  { a: '/tu-invernadero', texto: 'Tu invernadero' },
  { a: '/contact', texto: 'Contacto' },
];

const CLIENTE = [
  { a: '/cuenta/pedidos', texto: 'Mis pedidos' },
  { a: '/cuenta/dispositivos', texto: 'Mis dispositivos' },
  { a: '/cuenta', texto: 'Mis datos' },
];

const ADMIN = [
  { a: '/admin', texto: 'Inicio' },
  { a: '/admin/pedidos', texto: 'Pedidos' },
  { a: '/admin/productos', texto: 'Productos' },
  { a: '/admin/usuarios', texto: 'Usuarios' },
  { a: '/admin/dispositivos', texto: 'Dispositivos' },
  { a: '/admin/mensajes', texto: 'Mensajes' },
  { a: '/admin/reportes', texto: 'Reportes' },
  { a: '/admin/empresa', texto: 'Empresa' },
];

export const deCuenta = (user) => (user?.role === 'admin' ? ADMIN : CLIENTE);
export const nombreDeCuenta = (user) => (user?.role === 'admin' ? 'Administración' : 'Mi cuenta');
