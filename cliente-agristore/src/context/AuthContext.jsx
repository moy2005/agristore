/* eslint-disable react-refresh/only-export-components -- el hook vive junto a su proveedor */
// Estado de la sesión en pantalla. La sesión real está en cookies httpOnly del servidor:
// aquí solo se guardan los datos públicos del usuario para mostrar la interfaz.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
    registerRequest,
    loginRequest,
    logoutRequest,
    verifyTokenRequest,
    getUsersRequest,
    getUserRequest,
    updateUserRequest,
    deleteUserRequest,
} from '../api/auth.js';
import { mensajeDeError } from '../lib/formato.js';

export const AuthContext = createContext(null);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [errors, setErrors] = useState([]);
    const [loading, setLoading] = useState(true);

    const verifyToken = useCallback(async () => {
        try {
            const res = await verifyTokenRequest();
            setUser(res.data?.id ? res.data : null);
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    }, []);

    const signup = useCallback(async (datos, captchaToken) => {
        try {
            const res = await registerRequest(datos, captchaToken);
            return { success: Boolean(res.data?.success) };
        } catch (error) {
            setErrors([mensajeDeError(error, 'No se pudo completar el registro')]);
            return { success: false };
        }
    }, []);

    const signin = useCallback(async (datos, captchaToken) => {
        try {
            setLoading(true);
            const res = await loginRequest(datos, captchaToken);
            setUser(res.data);
        } catch (error) {
            setErrors([mensajeDeError(error, 'No se pudo iniciar sesión')]);
        } finally {
            setLoading(false);
        }
    }, []);

    const logout = useCallback(async () => {
        setUser(null);
        try {
            await logoutRequest();
        } catch {
            // Aunque falle la red, en pantalla la sesión ya se cerró; las cookies expiran solas
        }
    }, []);

    const getUsers = useCallback(() => getUsersRequest(), []);
    const getUser = useCallback(async (id) => (await getUserRequest(id)).data, []);
    const deleteUser = useCallback(async (id) => (await deleteUserRequest(id)).data, []);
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
        const alExpirar = () => setUser(null);
        window.addEventListener('sesion:expirada', alExpirar);
        return () => window.removeEventListener('sesion:expirada', alExpirar);
    }, [verifyToken]);

    useEffect(() => {
        if (errors.length === 0) return undefined;
        const timer = setTimeout(() => setErrors([]), 5000);
        return () => clearTimeout(timer);
    }, [errors]);

    const value = useMemo(
        () => ({
            user,
            isAuthenticated: Boolean(user),
            loading,
            errors,
            signup,
            signin,
            logout,
            verifyToken,
            getUsers,
            getUser,
            updateUser,
            deleteUser,
        }),
        [user, loading, errors, signup, signin, logout, verifyToken, getUsers, getUser, updateUser, deleteUser],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
