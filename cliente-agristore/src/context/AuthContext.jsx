/* eslint-disable react-refresh/only-export-components -- el hook vive junto a su proveedor */
// Estado de la sesión en pantalla. La sesión real está en cookies httpOnly del servidor:
// aquí solo se guardan los datos públicos del usuario para mostrar la interfaz.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { consultas } from '../consultas/cliente.js';
import {
    registerRequest,
    loginRequest,
    logoutRequest,
    verifyTokenRequest,
    updateUserRequest,
} from '../api/auth.js';

// El servidor deja `sesion=1` junto a las cookies protegidas: sin ella no hay nada que preguntar
const haySesion = () => /(^|; )sesion=1/.test(document.cookie);

// Con mala señal o el servidor ocupado no se sabe si hay sesión: se insiste antes de pedir que entre de nuevo
const REINTENTOS_MS = [1000, 3000];
const preguntarQuienEs = async (intento = 0) => {
    try {
        return (await verifyTokenRequest()).data;
    } catch (error) {
        if (error.response?.status === 401 || intento === REINTENTOS_MS.length) throw error;
        await new Promise((listo) => setTimeout(listo, REINTENTOS_MS[intento]));
        return preguntarQuienEs(intento + 1);
    }
};

export const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
    return context;
};

// Lo consultado con una cuenta no debe verse con la siguiente
const olvidarCuenta = () => consultas.removeQueries({ queryKey: ['cuenta'] });

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    const verifyToken = useCallback(async () => {
        if (!haySesion()) {
            setUser(null);
            setLoading(false);
            return;
        }
        try {
            const quien = await preguntarQuienEs();
            setUser(quien?.id ? quien : null);
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    // Crear cuenta y entrar dejan la sesión abierta. Los errores los muestra cada formulario
    const signup = useCallback(async (datos, captchaToken) => setUser((await registerRequest(datos, captchaToken)).data), []);
    const signin = useCallback(async (datos, captchaToken) => setUser((await loginRequest(datos, captchaToken)).data), []);

    const logout = useCallback(async () => {
        setUser(null);
        olvidarCuenta();
        try {
            await logoutRequest();
        } catch {
            // Aunque falle la red, en pantalla la sesión ya se cerró; las cookies expiran solas
        }
    }, []);

    const updateUser = useCallback(async (id, datos) => {
        const res = await updateUserRequest(id, datos);
        // Si el usuario editó su propio perfil, se refleja de inmediato
        setUser((actual) => (actual && String(actual.id) === String(id) ? { ...actual, ...res.data, id: actual.id } : actual));
        return res.data;
    }, []);

    useEffect(() => {
        // Versiones anteriores guardaban el JWT en localStorage: se borra si quedó alguno
        localStorage.removeItem('token');
        verifyToken();
        // El cliente HTTP avisa cuando ya no puede renovar la sesión
        const alExpirar = () => {
            setUser(null);
            olvidarCuenta();
        };
        window.addEventListener('sesion:expirada', alExpirar);
        return () => window.removeEventListener('sesion:expirada', alExpirar);
    }, [verifyToken]);

    const value = useMemo(
        () => ({
            user,
            isAuthenticated: Boolean(user),
            loading,
            signup,
            signin,
            logout,
            verifyToken,
            updateUser,
        }),
        [user, loading, signup, signin, logout, verifyToken, updateUser],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
