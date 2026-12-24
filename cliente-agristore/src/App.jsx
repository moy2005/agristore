import { QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { consultas } from './consultas/cliente.js';

// Lo que comparten todas las páginas. `children` es el enrutador; `alActivar`: la página ya venía
// escrita en el HTML y aquí solo se vuelve interactiva.
function App({ children, alActivar }) {
  return (
    <QueryClientProvider client={consultas}>
      <AuthProvider>
        <CartProvider alActivar={alActivar}>{children}</CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
