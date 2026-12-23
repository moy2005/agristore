// Crea un contexto con la lista de un recurso del API y sus operaciones CRUD.
// `rutaLista` sirve cuando la lista completa está en otra dirección (/politicas/todos).
// Las operaciones relanzan el error para que cada página muestre el mensaje adecuado.

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import api from '../api/http';

export function crearContextoCrud({ ruta, rutaLista = ruta, nombres }) {
    const Contexto = createContext(null);

    function Proveedor({ children }) {
        const [lista, setLista] = useState([]);
        const [cargado, setCargado] = useState(false); // ya respondió el API, con datos o con error

        const obtenerTodos = useCallback(async () => {
            try {
                const { data } = await api.get(rutaLista);
                setLista(data);
                return data;
            } finally {
                setCargado(true);
            }
        }, []);

        const obtener = useCallback(async (id) => (await api.get(`${ruta}/${id}`)).data, []);

        const crear = useCallback(async (datos) => {
            const { data } = await api.post(ruta, datos);
            setLista((actual) => [...actual, data]);
            return data;
        }, []);

        const actualizar = useCallback(async (id, datos) => {
            const { data } = await api.put(`${ruta}/${id}`, datos);
            setLista((actual) => actual.map((item) => (item._id === id ? { ...item, ...data } : item)));
            return data;
        }, []);

        const borrar = useCallback(async (id) => {
            await api.delete(`${ruta}/${id}`);
            setLista((actual) => actual.filter((item) => item._id !== id));
        }, []);

        const value = useMemo(
            () => ({
                [nombres.lista]: lista,
                cargado,
                [nombres.obtenerTodos]: obtenerTodos,
                [nombres.obtener]: obtener,
                [nombres.crear]: crear,
                [nombres.actualizar]: actualizar,
                [nombres.borrar]: borrar,
            }),
            [lista, cargado, obtenerTodos, obtener, crear, actualizar, borrar],
        );

        return <Contexto.Provider value={value}>{children}</Contexto.Provider>;
    }

    const useContexto = () => {
        const contexto = useContext(Contexto);
        if (!contexto) throw new Error(`Falta el proveedor de ${ruta}`);
        return contexto;
    };

    return { Proveedor, usar: useContexto };
}
