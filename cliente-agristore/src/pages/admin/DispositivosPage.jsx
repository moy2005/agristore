import Encabezado from '../../components/admin/Encabezado.jsx';
import { Buscar, Pestanas } from '../../components/admin/Filtros.jsx';
import { Abrir, Celda, Fila, Principal, Tabla } from '../../components/admin/Tabla.jsx';
import Consultado from '../../components/info/Consultado.jsx';
import { useDispositivos } from '../../consultas/dispositivos';
import { useAhora } from '../../hooks/useAhora';
import { useFiltros } from '../../hooks/useFiltros';
import { antiguedad, enLinea } from '../../lib/invernadero/equipo';
import { desdeCuandoCorto } from '../../lib/tiempo';

const sinAcentos = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const duenoDe = ({ user }) => (user ? `${user.realName} ${user.lastName}` : 'Sin dueño');

const coincide = (equipo, palabras) => {
  const texto = sinAcentos(`${equipo.name} ${equipo.macAddress} ${duenoDe(equipo)} ${equipo.user?.email ?? ''}`);
  return palabras.every((p) => texto.includes(p));
};

const conexionDe = (estado, ahora) => {
  if (!estado) return 'Aún no envía datos';
  return enLinea(estado, ahora) ? 'En línea' : `Sin conexión ${desdeCuandoCorto(antiguedad(estado, ahora))}`;
};

function DispositivosPage() {
  const { leer, hay } = useFiltros();
  const { data, error, refetch } = useDispositivos();
  const ahora = useAhora(5000);
  const conexion = leer('conexion', ['si', 'no']);
  const palabras = sinAcentos(leer('q') ?? '').split(/\s+/).filter(Boolean);

  const equipos = data?.map((e) => ({ ...e, conectado: enLinea(e.estado, ahora) }));
  const conectados = equipos?.filter((e) => e.conectado).length;
  const visibles = equipos?.filter((e) => (!conexion || e.conectado === (conexion === 'si')) && coincide(e, palabras));

  return (
    <>
      <Encabezado titulo="Dispositivos" nota={equipos && `${equipos.length} ${equipos.length === 1 ? 'equipo' : 'equipos'}, ${conectados} en línea`} />
      <div className="filtros">
        <Buscar texto="Nombre, código o dueño" />
        <Pestanas
          param="conexion"
          etiqueta="Filtrar por conexión"
          opciones={[
            ['', 'Todos'],
            ['si', 'En línea'],
            ['no', 'Sin conexión', equipos && equipos.length - conectados],
          ]}
        />
      </div>
      <Consultado consulta={{ data: visibles, error, refetch }} vacio={hay ? 'Ningún equipo coincide.' : 'Todavía nadie ha registrado un equipo.'}>
        {(lista) => (
          <Tabla tipo="equipos" etiqueta="Dispositivos" columnas={['Equipo', 'Código (MAC)', 'Dueño', 'Estado', '']}>
            {lista.map((e) => (
              <Fila key={e._id}>
                <Celda de="nombre">
                  <Principal a={encodeURIComponent(e.macAddress)}>{e.name}</Principal>
                </Celda>
                <Celda de="codigo">{e.macAddress}</Celda>
                <Celda de="persona">{duenoDe(e)}</Celda>
                <Celda de="estado">
                  <span className="estado" data-estado={e.estado ? (e.conectado ? 'en-linea' : 'sin-conexion') : undefined}>
                    {conexionDe(e.estado, ahora)}
                  </span>
                </Celda>
                <Celda de="accion">
                  <Abrir>Abrir panel</Abrir>
                </Celda>
              </Fila>
            ))}
          </Tabla>
        )}
      </Consultado>
    </>
  );
}

export default DispositivosPage;
