# Instalación, configuración y despliegue

Cómo ejecutar Genomap en tu computadora, configurar un servidor, desplegarlo con Docker Compose y anclar huellas en Stellar Testnet.

📍 Navegación: [README](../README.md) · [Arquitectura](ARQUITECTURA.md) · [Roles y flujos](ROLES-Y-FLUJOS.md) · [MCP y agentes](MCP-Y-AGENTES.md) · [Contrato](CONTRATO.md) · [Seguridad](SEGURIDAD.md) · **Despliegue** · [Desarrollo](DESARROLLO.md) · [Modelo de negocio](MODELO-DE-NEGOCIO.md) · [Visión](VISION.md)

---

## Índice

1. [Requisitos](#1-requisitos)
2. [Inicio rápido en local](#2-inicio-rápido-en-local)
3. [Crear el primer moderador](#3-crear-el-primer-moderador)
4. [Variables de entorno](#4-variables-de-entorno)
5. [Configurar un servidor](#5-configurar-un-servidor)
6. [Desplegar con Docker Compose](#6-desplegar-con-docker-compose)
7. [Anclaje local opcional (standalone)](#7-anclaje-local-opcional-standalone)
8. [Verificar en Stellar Testnet](#verificar-en-stellar-testnet)
9. [Solución de problemas](#9-solución-de-problemas)

---

## 1. Requisitos

- **Node.js 22.13 o superior** (usa `node:sqlite`).
- Para el contrato: Rust, la CLI de Stellar y el objetivo `wasm32v1-none` (ver [Contrato](CONTRATO.md#compilar-y-probar-en-local)). **No** hacen falta para ejecutar la app.
- Opcional: Docker y Docker Compose para el despliegue.

## 2. Inicio rápido en local

Desde la raíz del repositorio, en Windows (PowerShell):

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd start
```

En Linux o macOS:

```bash
cp -n .env.example .env
npm ci && npm test && npm run build && npm start
```

Abre <http://127.0.0.1:4173/>. Una sola aplicación de página sirve todas las pantallas desde el **mismo origen que la API**, así que usa la URL del servidor y no un `file://`. `design/preview.html` es la guía de estilo independiente.

- Base de datos por defecto: `.pilot-data/genomap.sqlite` (cámbiala con `GENOMAP_DB_PATH`).
- El servidor escucha en `127.0.0.1` por defecto; `GENOMAP_PORT` cambia el puerto.
- Sin `GENOMAP_AUTH_SECRET`, el servidor genera un secreto nuevo en cada arranque: al reiniciar hay que volver a iniciar sesión (las cuentas y registros siguen en SQLite).
- Sin las variables de Stellar, la app corre **sin ledger**: las huellas se firman pero no se anclan.

## 3. Crear el primer moderador

El registro nunca concede permisos de moderador. Ejecuta esto desde la raíz, contra la **misma** base de datos que la app, con un correo **nuevo** y una contraseña propia de 12 a 128 caracteres (un correo existente no se promueve):

```powershell
$env:GENOMAP_MODERATOR_EMAIL = Read-Host 'Correo del nuevo moderador'
$password = Read-Host 'Contraseña del moderador' -AsSecureString
$env:GENOMAP_MODERATOR_PASSWORD = [pscredential]::new('moderator', $password).GetNetworkCredential().Password
try {
  npm.cmd run bootstrap:moderator
} finally {
  Remove-Item Env:GENOMAP_MODERATOR_PASSWORD, Env:GENOMAP_MODERATOR_EMAIL
  $password.Dispose()
}
```

En un despliegue sin terminal puedes definir `GENOMAP_MODERATOR_EMAIL` y `GENOMAP_MODERATOR_PASSWORD` y redesplegar (ver [sección 6](#6-desplegar-con-docker-compose)).

## 4. Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | :---: | --- |
| `GENOMAP_PUBLIC_ORIGIN` | En servidor | Origen público exacto, p. ej. `https://genomap.arroz.dev`, sin ruta ni barra final. Una solicitud con otro `Host` recibe `421` |
| `GENOMAP_AUTH_SECRET` | En servidor | Secreto estable y aleatorio de ≥ 32 caracteres. También firma la cookie del validador. No lo subas a Git |
| `GENOMAP_HOST` / `GENOMAP_PORT` | No | Dirección (`127.0.0.1`) y puerto (`4173`) internos |
| `GENOMAP_DB_PATH` | No | Ruta del archivo SQLite |
| `GENOMAP_STELLAR_NETWORK` | No | `standalone` (por defecto) o `testnet` |
| `GENOMAP_STELLAR_CONTRACT_ID` | En Testnet | ID del contrato de registro |
| `GENOMAP_STELLAR_ISSUER_SECRET` | En Testnet (VPS) | Semilla `S…` de la cuenta publicadora de **Testnet** |
| `GENOMAP_STELLAR_ISSUER_ALIAS` | En Testnet (local) | Alias de la CLI de Stellar. **Elige exactamente uno** entre alias y semilla |
| `GENOMAP_STELLAR_RPC_URL` | Solo standalone | RPC HTTP local. En Testnet déjala sin definir |
| `GENOMAP_MCP_PUBLIC_URL` | Para agentes | Dirección pública del servicio MCP |
| `GENOMAP_URL` | Servicio MCP | La app vista desde el servicio MCP |
| `GENOMAP_MCP_HOST` / `GENOMAP_MCP_PORT` | No | Escucha del servicio MCP (`127.0.0.1`, `4174`) |
| `GENOMAP_API_KEY` | Modo stdio | Clave `gmk_…` del agente |
| `GENOMAP_MODERATOR_EMAIL` / `_PASSWORD` | Una vez | Crean el primer moderador al iniciar (quita la contraseña después) |
| `WALLETCONNECT_PROJECT_ID` | No | Habilita vincular billetera con QR desde el móvil (proyecto gratuito en cloud.reown.com) |

Plantilla comentada: [`.env.example`](../.env.example).

## 5. Configurar un servidor

Para un proxy inverso que termina HTTPS:

1. Crea un `.env` propio del servidor con `GENOMAP_PUBLIC_ORIGIN` y `GENOMAP_AUTH_SECRET`.
2. Mantén `GENOMAP_HOST=127.0.0.1` si el proxy llega a la app; usa `0.0.0.0` solo si necesita alcanzarla por una red privada.
3. Haz que el proxy **conserve el `Host` público**.
4. **No** expongas el puerto HTTP interno a Internet.
5. Persiste `.pilot-data/` (o el directorio de tu ruta SQLite) entre reinicios.

## 6. Desplegar con Docker Compose

[`docker-compose.yml`](../docker-compose.yml) construye **una imagen** y levanta dos servicios detrás de un proxy como Traefik (por ejemplo en Dokploy). **No publica puertos del host**.

| Servicio | Puerto interno | Qué es |
| --- | --- | --- |
| `app` | 4173 | Sitio web y API. Apunta tu dominio aquí |
| `mcp` | 4174 | Servidor MCP en `/mcp` (salud en `/health`). Opcional |

1. Define en tu plataforma (o en un `.env` privado junto al compose):

   ```dotenv
   GENOMAP_PUBLIC_ORIGIN=https://genomap.ejemplo.com
   GENOMAP_AUTH_SECRET=<aleatorio, al menos 32 caracteres>
   GENOMAP_STELLAR_ISSUER_SECRET=<semilla S... de la cuenta publicadora de TESTNET>
   # Opcional: GENOMAP_STELLAR_CONTRACT_ID=<otro contrato>
   ```

   `GENOMAP_PUBLIC_ORIGIN` debe coincidir exactamente con el dominio (https, sin barra final).
2. Despliega y asocia tu dominio al servicio `app`, puerto `4173`.
3. Crea el primer moderador definiendo `GENOMAP_MODERATOR_EMAIL` y `GENOMAP_MODERATOR_PASSWORD` y redesplegando. La app crea la cuenta al iniciar si el correo es nuevo, y lo indica en su registro; **nunca** promueve ni modifica una cuenta existente. Tras el primer inicio de sesión, **elimina la contraseña** y redespliega.

Detalles útiles:

- **Salud:** el servicio `app` usa `/api/health` por el host interno `app:4173`. Esa ruta existe a propósito porque el validador está protegido y respondería `401` a una comprobación anónima.
- **Persistencia:** cuentas y huellas viven en el volumen `genomap-data`. Haz copia de seguridad y no lo borres con `docker compose down -v`.
- **MCP:** el servicio `mcp` autentica cada solicitud contra la app. Para compartir el dominio de la app o usar uno propio, ver [MCP y agentes](MCP-Y-AGENTES.md#8-despliegue-del-servicio-mcp).
- **Tras un proxy**, el límite de inicio de sesión (100/min) se comparte entre todos los visitantes.

## 7. Anclaje local opcional (standalone)

Deja las tres variables sin definir para ejecutar sin ledger. Para anclar en una red local, define las tres **antes** de arrancar el servidor:

| Variable | Valor |
| --- | --- |
| `GENOMAP_STELLAR_RPC_URL` | Un RPC HTTP ya en marcha en `127.0.0.1` con la red *standalone* de Stellar |
| `GENOMAP_STELLAR_CONTRACT_ID` | ID del contrato desplegado localmente |
| `GENOMAP_STELLAR_ISSUER_SECRET` | Semilla secreta del publicador local, solo en el proceso del servidor |

Cuando un organizador firma una huella de alguien con billetera vinculada, la app registra al organizador en el contrato (una vez) y escribe el registro en la billetera. Una huella se muestra como *anclada* **solo** cuando la transacción tiene éxito; si no, queda firmada y se puede reintentar. El publicador es la cuenta de la plataforma, no la billetera de un builder ni de un organizador.

## Verificar en Stellar Testnet

Desde la raíz, en el terminal PowerShell donde `stellar keys ls` muestra el alias autorizado. Compila antes el Wasm (ver [Contrato](CONTRATO.md#compilar-y-probar-en-local)); Docker no hace falta.

```powershell
npm.cmd run verify:testnet -- zkoster-admin
```

Este script modifica **solo SDF Stellar Testnet**: resuelve la identidad de la CLI antes de contactar la red, comprueba la frase de red del RPC oficial y usa Friendbot solo si la cuenta no existe. Sube el Wasm compilado, despliega el contrato con esa cuenta como administrador, aprueba un organizador sintético, escribe un registro sintético en una billetera aleatoria y lo relee. Solo firma la CLI; el script nunca imprime ni exporta una semilla y nunca lee registros de la aplicación.

Al terminar imprime un resultado verificado con el ID del contrato y los hashes de las transacciones, y guarda un diario no secreto en `.pilot-data/genomap-testnet-verification.json`. Si la ejecución se detiene tras crear ese diario, inspecciona los hashes en Testnet antes de hacer nada más: el script no repite un envío ni crea un segundo despliegue mientras exista el diario.

Para usar un contrato verificado, edita el `.env` privado y reinicia (esto **no** redespliega):

```dotenv
GENOMAP_STELLAR_NETWORK=testnet
GENOMAP_STELLAR_ISSUER_ALIAS=zkoster-admin
GENOMAP_STELLAR_CONTRACT_ID=<contractId verificado>
```

### Cómo firma el servidor en Testnet

Define **exactamente uno**; el servidor se niega a iniciar con ambos o con ninguno:

| Dónde | Ajuste |
| --- | --- |
| Tu computadora (con la CLI de Stellar) | `GENOMAP_STELLAR_ISSUER_ALIAS=zkoster-admin`. El alias solo existe donde se ejecutó `stellar keys add` |
| Un VPS limpio (sin CLI) | `GENOMAP_STELLAR_ISSUER_SECRET=S…`, la semilla de la cuenta publicadora de **Testnet**, en el `.env` privado del servidor. No la subas a Git, no reutilices una llave de Mainnet y rótala si el archivo se filtra |

Ambas firman por la misma cuenta publicadora, así que el contrato desplegado sigue funcionando. **Mainnet no está soportado** en este modo.

En modo Testnet deja `GENOMAP_STELLAR_RPC_URL` sin definir (la app usa el endpoint HTTPS oficial de SDF y no acepta alternativas ni redirecciones) y deja `GENOMAP_DB_PATH` sin definir (Testnet usa `.pilot-data/genomap-testnet.sqlite`, separada de la base standalone). Crea un moderador aparte y usa datos ficticios. Testnet [se reinicia periódicamente](https://developers.stellar.org/docs/networks#testnet-and-futurenet-data-reset): redespliega y actualiza el ID del contrato si ocurre.

## 9. Solución de problemas

| Síntoma | Causa probable | Qué hacer |
| --- | --- | --- |
| El contenedor `app` figura como *unhealthy* | Comprobación de salud contra una ruta protegida | Usa la versión actual: el healthcheck consulta `/api/health` |
| `421` en todas las solicitudes | `GENOMAP_PUBLIC_ORIGIN` no coincide con el dominio, o el proxy no conserva el `Host` | Ajusta la variable y la configuración del proxy |
| Hay que iniciar sesión tras cada reinicio | Falta `GENOMAP_AUTH_SECRET` | Define uno estable de ≥ 32 caracteres |
| El servidor no inicia en Testnet | Se definieron alias **y** semilla, o ninguno | Deja exactamente uno |
| Los agentes no pueden conectarse | Falta `GENOMAP_MCP_PUBLIC_URL` o el enrutado de `/mcp` | Ver [MCP y agentes](MCP-Y-AGENTES.md#8-despliegue-del-servicio-mcp) |
| `401 key_required` con `curl` | Es lo esperado: el validador no es una API pública | Usa un agente con clave por MCP o la web |
| La app corre pero las huellas no se anclan | Faltan variables de Stellar (modo sin ledger) | Define red, contrato y emisor |

---

⬅️ [Seguridad](SEGURIDAD.md) · [README](../README.md) · ➡️ [Desarrollo](DESARROLLO.md)
