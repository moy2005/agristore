import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProductProvider } from './context/ProductContext.jsx';
import { CategoryProvider } from './context/CategoryContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { consultas } from './consultas/cliente.js';
import { router } from './rutas.jsx';

// Los proveedores no piden datos al montarse: cada página carga lo que necesita
const proveedores = [
  AuthProvider,
  ProductProvider,
  CategoryProvider,
  CartProvider,
];

function App() {
  return (
    <QueryClientProvider client={consultas}>
      {proveedores.reduceRight(
        (hijos, Proveedor) => (
          <Proveedor>{hijos}</Proveedor>
        ),
        <RouterProvider router={router} />,
      )}
    </QueryClientProvider>
  );
}

export default App;
