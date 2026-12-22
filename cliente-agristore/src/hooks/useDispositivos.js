import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

// Dispositivos IoT del usuario con sesión: lista y alta
export const useDispositivos = () => {
    const { user } = useAuth();
    const [dispositivos, setDispositivos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const recargar = useCallback(async () => {
        if (!user?.id) {
            setDispositivos([]);
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const { data } = await api.get(`/usuarios/${user.id}/dispositivos`);
            setDispositivos(data);
            setError(null);
        } catch {
            setError('No se pudieron cargar tus dispositivos');
        } finally {
            setLoading(false);
        }
    }, [user?.id]);

    useEffect(() => {
        recargar();
    }, [recargar]);

    // Lanza el error para que el formulario muestre el mensaje del servidor
    const asignarDispositivo = async ({ macAddress, name }) => {
        const { data } = await api.post('/dispositivos', { macAddress, name });
        await recargar();
        return data;
    };

    return { dispositivos, loading, error, asignarDispositivo, recargar };
};
