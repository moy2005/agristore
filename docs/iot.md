# Control IoT del invernadero

AgriStore controla invernaderos equipados con un ESP32: lee temperatura, humedad del aire, humedad del suelo y luz, y acciona la ventana (servo), el riego y dos ventiladores con velocidad regulable.

## Arquitectura

```mermaid
flowchart LR
    U[Navegador<br/>panel del cliente] -- "HTTPS + cookie de sesión<br/>POST /api/actuadores/control-actuador" --> API[API AgriStore<br/>Vercel]
    U -- "HTTPS + cookie de sesión<br/>GET /api/estado-dispositivo/:mac/ultimo" --> API
    API -- "MQTT sobre WSS<br/>mi/topico/&lt;actuador&gt;/&lt;mac&gt;" --> B[(Broker MQTT<br/>flespi)]
    B -- comandos --> E[ESP32<br/>invernadero]
    E -- "HTTPS + X-Device-Key<br/>POST /api/estado-dispositivo" --> API
    API --> DB[(MongoDB Atlas)]
```

- **El navegador nunca se conecta al broker.** Los comandos pasan por el API, que comprueba la sesión, que el dispositivo pertenece al usuario y que el comando está en la lista blanca, y deja constancia en el historial.
- **El panel consulta el último estado cada 3 segundos** mientras la pestaña está visible. Un dispositivo se muestra *en línea* si reportó en los últimos 2 minutos.
- **El ESP32 se autentica ante el API** con una clave propia (cabecera `X-Device-Key`).

## Comandos

`POST /api/actuadores/control-actuador` con sesión iniciada:

```json
{ "macAddress": "AA:BB:CC:DD:EE:FF", "actuatorType": "riego", "command": "activar" }
```

| `actuatorType` | Comandos válidos | Tópicos MQTT publicados | Historial |
|---|---|---|---|
| `servo` | `abrir`, `cerrar` | `mi/topico/servo/<mac>` | ventana |
| `riego` | `activar`, `desactivar` | `mi/topico/riego/<mac>` | riego |
| `ventilador` | `encender`, `apagar` | `mi/topico/ventilador1/<mac>` y `mi/topico/ventilador2/<mac>` | ventilador |
| `velocidad` | entero de `0` a `255` (PWM) | `mi/topico/ventilador/speed/<mac>` | ventilador |

El payload MQTT es el comando en texto plano, con QoS 1. Respuestas del API:

| Código | Significado |
|---|---|
| 200 | Comando publicado y registrado en el historial |
| 400 | Actuador o comando no válido |
| 401 | Sin sesión |
| 404 `DEVICE_NOT_FOUND` | El dispositivo no existe o no es del usuario |
| 429 `RATE_LIMITED` | Más de 30 comandos por minuto desde la misma IP |
| 503 `MQTT_UNAVAILABLE` | El broker no confirmó la publicación en 8 s |

## Telemetría del ESP32

`POST /api/estado-dispositivo`, con cabecera `X-Device-Key: agk_…`:

```json
{
  "macAddress": "AA:BB:CC:DD:EE:FF",
  "temperatura": 24.5,
  "humedad": 61,
  "humedadSuelo": 47,
  "luz": 620,
  "ventanaAbierta": false,
  "ventiladorActivo": true,
  "ventiladorVelocidad": 180,
  "riegoActivo": false
}
```

- `luz` es opcional; el resto es obligatorio.
- Los números pueden llegar como texto (`"24.5"`). Los booleanos aceptan `true`/`false`, `"true"`/`"false"` y `1`/`0`.
- Valores no numéricos, infinitos o fuera de ±100 000 se rechazan con 400.
- Se guarda el **último estado** de cada dispositivo y, como máximo **una lectura por minuto**, en la colección time series `lecturas`, que se borra sola a los **90 días**.

El ESP32 también puede reportar acciones propias (por ejemplo, un riego automático) en `POST /api/historial-acciones`, con la misma cabecera:

```json
{ "macAddress": "AA:BB:CC:DD:EE:FF", "accion": "riego", "estadoAnterior": "Inactivo", "estadoNuevo": "Activo" }
```

### Consultas del panel (con sesión, solo el dueño o un administrador)

| Ruta | Devuelve |
|---|---|
| `GET /api/estado-dispositivo/:mac/ultimo` | Último estado reportado |
| `GET /api/estado-dispositivo/:mac?desde=&hasta=` | Lecturas del historial (por defecto las últimas 24 h, máximo 1 440) |
| `GET /api/estado-dispositivo/:mac/estadisticas` | Promedio, mínimo y máximo por día de los últimos 30 días |
| `GET /api/historial/:mac?accion=` | Acciones (comandos del panel y reportes del dispositivo) |

## Clave del dispositivo

1. En el panel, abre el dispositivo y pulsa **Generar clave**. La clave (`agk_…`) se muestra **una sola vez**. En la base solo se guarda su SHA-256 y en el panel se ve su prefijo.
2. Configúrala en el firmware como cabecera `X-Device-Key` en las peticiones al API.
3. Generar otra clave invalida la anterior. `DELETE /api/dispositivos/:id/clave` la revoca.

### Firmware sin clave (transición)

Mientras el firmware no envíe la cabecera, el API acepta la telemetría **solo si** se cumplen las tres condiciones:

- la MAC está registrada en el panel;
- ese dispositivo aún no tiene clave;
- la variable `IOT_REQUIRE_DEVICE_KEY` no es `true`.

La respuesta incluye `Deprecation: true` como recordatorio. Si alguna condición no se cumple, se responde:

| Código | Significado |
|---|---|
| 403 `DEVICE_NOT_REGISTERED` | La MAC no está registrada |
| 401 `DEVICE_KEY_REQUIRED` | El dispositivo tiene clave o el servidor exige clave |
| 401 `INVALID_DEVICE_KEY` | La clave no existe o es de otra MAC |

Cuando todos los dispositivos envíen su clave, define `IOT_REQUIRE_DEVICE_KEY=true` en el servidor.

### Cambio en el firmware (Arduino, `HTTPClient`)

```cpp
const char* DEVICE_KEY = "agk_...";  // la clave generada en el panel

http.begin(client, "https://<tu-api>/api/estado-dispositivo");
http.addHeader("Content-Type", "application/json");
http.addHeader("X-Device-Key", DEVICE_KEY);
int status = http.POST(payload);
```

## Broker MQTT (flespi)

| Token | Quién lo usa | ACL recomendada |
|---|---|---|
| `servidor-agristore` | API (`MQTT_USERNAME`) | publicar en `mi/topico/#` |
| `esp32-<mac>` (uno por invernadero) | firmware | suscribirse a `mi/topico/+/<mac>` y `mi/topico/ventilador/speed/<mac>` |

El navegador **no necesita token**: el antiguo `cliente-web` se puede borrar en flespi.

Ningún token debe tener acceso a la API REST de flespi. Con un token por invernadero, un dispositivo comprometido solo puede leer sus propios comandos.

## Simulador

Para probar sin hardware, `scripts/simulador-esp32.js` hace lo mismo que el firmware:

- escucha los comandos por MQTT;
- envía su estado al API;
- simula el clima: el ventilador y la ventana enfrían, y el riego humedece el suelo.

```bash
# 1. Registra en el panel un dispositivo con la MAC que quieras simular y genera su clave
# 2. Con el API corriendo (npm run dev):
cd servidor-agristore
npm run simulador -- --mac AA:BB:CC:DD:EE:FF --clave agk_xxx --intervalo 5
# Contra producción: añade --api https://<tu-api>/api
```

Usa las credenciales MQTT del `.env` del servidor, o `SIM_MQTT_USERNAME` y `SIM_MQTT_PASSWORD` si se le asigna un token propio con permiso de suscripción.

## Migración futura de tópicos

Los tópicos `mi/topico/<actuador>/<mac>` son los que escucha el firmware actual. Para pasar a `agristore/<deviceId>/cmd/<actuador>`:

1. Actualiza el firmware para que se suscriba a ambos esquemas.
2. Cambia el prefijo en `COMANDOS` (`servidor-agristore/src/modules/iot/actuadores.schema.js`) y en `actuadores.controller.js`.
3. Ajusta las ACL de flespi.
4. Retira el esquema antiguo del firmware.
