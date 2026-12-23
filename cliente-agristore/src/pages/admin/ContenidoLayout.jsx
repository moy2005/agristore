import { Outlet } from 'react-router-dom';
import { MisionProvider } from '../../context/misionContext';
import { VisionProvider } from '../../context/visionContext';
import { PoliticaProvider } from '../../context/politicaContext';
import { FAQProvider } from '../../context/preguntasFre';
import { UbicacionProvider } from '../../context/UbicacionContext';
import { RedesSocialesProvider } from '../../context/RedesSociales';

// Datos que comparten las páginas de Empresa. Se cargan solo al entrar a ellas
const proveedores = [MisionProvider, VisionProvider, PoliticaProvider, FAQProvider, UbicacionProvider, RedesSocialesProvider];

function ContenidoLayout() {
  return proveedores.reduceRight((hijos, Proveedor) => <Proveedor>{hijos}</Proveedor>, <Outlet />);
}

export default ContenidoLayout;
