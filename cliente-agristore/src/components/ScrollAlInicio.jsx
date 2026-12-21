import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Al cambiar de página se vuelve arriba (los cambios de filtros en la misma ruta no mueven el scroll)
export default function ScrollAlInicio() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
}
