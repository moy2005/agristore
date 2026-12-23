// A dónde va una persona al entrar: a la página que intentó abrir si es de su rol, o a su inicio.
// Las de /admin son de administradores; las de /cuenta y el pago, de clientes.
export const destinoDe = (user, estado) => {
  const esAdmin = user.role === 'admin';
  const { pathname, search = '' } = estado?.from ?? {};
  const deAdmin = pathname?.startsWith('/admin');
  const deCliente = pathname?.startsWith('/cuenta') || pathname === '/checkout';
  if (pathname && (esAdmin ? !deCliente : !deAdmin)) return pathname + search;
  return esAdmin ? '/admin' : '/cuenta';
};
