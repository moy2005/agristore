import { RouterProvider } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProductProvider } from './context/ProductContext.jsx';
import { CategoryProvider } from './context/CategoryContext.jsx';
import { MarcaProvider } from './context/MarcaContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { MisionProvider } from './context/misionContext.jsx';
import { VisionProvider } from './context/visionContext.jsx';
import { PoliticaProvider } from './context/politicaContext.jsx';
import { FAQProvider } from './context/preguntasFre.jsx';
import { UbicacionProvider } from './context/UbicacionContext.jsx';
import { RedesSocialesProvider } from './context/RedesSociales.jsx';
import { router } from './rutas.jsx';

// Los proveedores no piden datos al montarse: cada página carga lo que necesita
const proveedores = [
  AuthProvider,
  ProductProvider,
  CategoryProvider,
  MarcaProvider,
  MisionProvider,
  VisionProvider,
  PoliticaProvider,
  FAQProvider,
  UbicacionProvider,
  RedesSocialesProvider,
  CartProvider,
];

function App() {
  return proveedores.reduceRight(
    (hijos, Proveedor) => <Proveedor>{hijos}</Proveedor>,
    <RouterProvider router={router} />,
  );
}

export default App;
