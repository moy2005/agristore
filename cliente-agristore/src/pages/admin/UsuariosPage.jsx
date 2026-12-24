import { useState } from 'react';
import DialogoUsuario from '../../components/admin/DialogoUsuario.jsx';
import Encabezado from '../../components/admin/Encabezado.jsx';
import { Buscar, Pestanas } from '../../components/admin/Filtros.jsx';
import PieDeLista from '../../components/admin/PieDeLista.jsx';
import { Abrir, Celda, Fila, Principal, Tabla } from '../../components/admin/Tabla.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { useUsuarios } from '../../consultas/admin';
import { useAuth } from '../../context/AuthContext';
import { useFiltros } from '../../hooks/useFiltros';
import { formatoMes } from '../../lib/tiempo';

function UsuariosPage() {
  const { user } = useAuth();
  const { leer, pagina, hay } = useFiltros();
  const { data, error, refetch } = useUsuarios({ pagina, q: leer('q'), role: leer('tipo', ['cliente', 'admin']) });
  const [creando, setCreando] = useState(false);

  return (
    <>
      <Encabezado titulo="Usuarios" nota={data && `${data.total} ${data.total === 1 ? 'cuenta' : 'cuentas'}`}>
        <button type="button" className="boton" onClick={() => setCreando(true)}>
          Crear usuario
        </button>
      </Encabezado>
      <div className="filtros">
        <Buscar texto="Nombre o correo" />
        <Pestanas
          param="tipo"
          etiqueta="Filtrar por tipo de cuenta"
          opciones={[
            ['', 'Todos'],
            ['cliente', 'Clientes'],
            ['admin', 'Administradores'],
          ]}
        />
      </div>
      <Consultado consulta={{ data: data?.lista, error, refetch }} vacio={hay ? 'Ninguna cuenta coincide.' : 'Todavía no hay cuentas.'}>
        {(usuarios) => (
          <Tabla tipo="usuarios" etiqueta="Usuarios" columnas={['Nombre', 'Correo', 'Tipo', 'Desde', '']}>
            {usuarios.map((u) => (
              <Fila key={u._id}>
                <Celda de="nombre">
                  <Principal a={u._id === user.id ? '/admin/datos' : u._id}>{u._id === user.id ? 'Tú' : `${u.realName} ${u.lastName}`}</Principal>
                </Celda>
                <Celda de="correo">{u.email}</Celda>
                <Celda de="estado">
                  <span className="estado" data-estado={u.role}>
                    {u.role === 'admin' ? 'Administrador' : 'Cliente'}
                  </span>
                </Celda>
                <Celda de="fecha">{formatoMes(u.createdAt)}</Celda>
                <Celda de="accion">
                  <Abrir>Ver cuenta</Abrir>
                </Celda>
              </Fila>
            ))}
          </Tabla>
        )}
      </Consultado>
      {data && <PieDeLista total={data.total} />}
      {creando && <DialogoUsuario alCerrar={() => setCreando(false)} />}
    </>
  );
}

export default UsuariosPage;
