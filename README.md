<div align="center">

<img src="design/logo-wordmark.svg" alt="Genomap" height="64">

# Genomap

### Tu camino es tu prueba.

**Huellas verificables de los eventos a los que asistes y de lo que construyes, firmadas por organizadores aprobados y ancladas en Stellar.**

[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-FF6A2B.svg)](LICENSE)
[![Código abierto](https://img.shields.io/badge/c%C3%B3digo-abierto-4A1C3A.svg)](https://github.com/hallzyx/genomap)
[![Stellar Testnet](https://img.shields.io/badge/Stellar-Testnet-14121F.svg)](https://stellar.expert/explorer/testnet/contract/CBELLGK73SCFWDK7CRASWOHHCUPB23AYTHQHDLJ3K3W5MONI3Y5KQUV6)
[![Soroban](https://img.shields.io/badge/contrato-Soroban%20(Rust)-F2B84B.svg)](docs/CONTRATO.md)
[![MCP](https://img.shields.io/badge/agentes-MCP-5B5A8A.svg)](docs/MCP-Y-AGENTES.md)
[![Pruebas](https://img.shields.io/badge/pruebas-28%20OK-2E7D32.svg)](docs/DESARROLLO.md#2-pruebas)

[🌐 **App en vivo**](https://genomap.arroz.dev) · [🎬 **Video demo**](https://www.youtube.com/watch?v=U7T_fSBuJck) · [🏗️ **Arquitectura**](docs/ARQUITECTURA.md) · [📸 **Recorrido con capturas**](RECORRIDO.md)

</div>

---

## 🔗 Enlaces

| Recurso | Enlace |
| --- | --- |
| 🌐 App en vivo | <https://genomap.arroz.dev> |
| 👤 Perfil verificable de ejemplo | <https://genomap.arroz.dev/v/arrozdev> |
| 🎬 Video demo | <https://www.youtube.com/watch?v=U7T_fSBuJck> |
| 💻 Repositorio | <https://github.com/hallzyx/genomap> |
| ⛓️ Contrato en Stellar Testnet | [`CBELLGK7…KQUV6`](https://stellar.expert/explorer/testnet/contract/CBELLGK73SCFWDK7CRASWOHHCUPB23AYTHQHDLJ3K3W5MONI3Y5KQUV6) |

## 📚 Índice

1. [El problema](#-el-problema)
2. [La solución](#-la-solución)
3. [Cómo funciona](#-cómo-funciona)
4. [Roles](#-roles)
5. [Qué lo hace especial](#-qué-lo-hace-especial)
6. [Arquitectura en una imagen](#-arquitectura-en-una-imagen)
7. [Tecnologías](#-tecnologías)
8. [Instrucciones para ejecutarlo](#-instrucciones-para-ejecutarlo)
9. [Agentes de IA (MCP)](#-agentes-de-ia-mcp)
10. [Mapa de la documentación](#-mapa-de-la-documentación)
11. [Estructura del repositorio](#-estructura-del-repositorio)
12. [Estado y límites](#-estado-y-límites)
13. [Contribuir y licencia](#-contribuir-y-licencia)

---

## 🧩 El problema

Lo que un builder demuestra en la comunidad Web3 y Stellar —haber asistido a un evento, ganado un hackatón, dado una charla o ayudado a organizarlo— hoy vive en **capturas de pantalla, PDFs y la palabra de alguien**:

- 🖼️ **Es fácil de falsificar.** Una captura de un podio o un certificado en PDF se edita en un minuto.
- 🔍 **No se puede comprobar.** Quien recluta o patrocina no tiene cómo verificarlo sin escribirle al organizador.
- 👤 **Depende de una sola persona.** Si el organizador no responde, o el evento desaparece, el logro queda sin respaldo.

### 📊 Contexto y datos que respaldan el problema

La comunidad Stellar en el Perú está en una **etapa muy temprana, pero ya activa**, y el problema crece con ella:

- En Lima ya hay encuentros como el meetup **Stellar x BAF** (13 de septiembre de 2025, **51 asistentes** según su página) y el buildathon **"La Ruta de Puqi"** de Ethereum Lima y Stellar en la PUCP ([fuente 1](https://luma.com/1hfidwbh), [fuente 2](https://luma.com/zcqhrl3a?locale=es)).
- Stellar tiene un **programa de embajadores** con capítulo en Latinoamérica ([fuente](https://stellar.gitbook.io/ambassador-program/chapters/latin-america)) y financia a quienes construyen: el Stellar Community Fund reportó cerca de **4 millones de dólares a 88 proyectos** en el cuarto trimestre de 2023 ([fuente](https://stellar.org/blog/foundation-news/stellar-development-foundation-q4-2023-in-review)).
- El talento cripto se globaliza: a enero de 2024, el **74 %** de los desarrolladores web3 vivía fuera de EE. UU., y Latinoamérica entre otras regiones ganó cerca de **20 %** de participación desde 2018 ([Electric Capital](https://www.developerreport.com/developer-report-geography/2023)).

Cada evento y cada hackatón dejan listas y capturas, **no un rastro verificable y portable**. Genomap apuesta a que, con más comunidades, eventos y empresas buscando talento, **quien ya tenga ese rastro será el nexo** entre todos. Lee la [visión completa y sus límites](docs/VISION.md); son cifras públicas de terceros que no miden específicamente el Perú, y Genomap aún no tiene métricas propias.

## 💡 La solución

Genomap convierte cada logro en una **huella**: un registro **firmado por un organizador aprobado** y **anclado en Stellar** contra la billetera del builder. El conjunto de huellas forma su **rastro** (su "genoma"): un historial público, que él mismo decide compartir, y que **cualquiera puede verificar en segundos contra la red**, sin confiar en Genomap.

```mermaid
flowchart LR
    A["🎟️ Evento<br/>(presencial u online)"] --> B["✍️ El organizador firma<br/>la huella"]
    B --> C["⛓️ Se ancla en Stellar<br/>(contrato Soroban)"]
    C --> D["🧬 Rastro público<br/>del builder"]
    D --> E["🔎 Cualquiera lo verifica<br/>contra la red"]
    D --> F["🤖 Agentes de IA lo consultan<br/>por MCP"]
```

> **Lo que va en la cadena:** billetera, tipo de huella, evento, fecha, organizador y un hash del registro completo. **Lo que nunca va:** nombres, correos ni biografías. Más en [Arquitectura](docs/ARQUITECTURA.md#4-decisión-clave-qué-va-en-la-cadena-y-qué-no).

## ⚙️ Cómo funciona

```mermaid
sequenceDiagram
    autonumber
    actor B as Builder
    actor O as Organizador
    participant G as Genomap
    participant S as Stellar
    actor R as Reclutador / Agente IA

    B->>G: Crea su cuenta, elige @usuario y vincula su billetera (permanente)
    O->>G: Pide ser organizador → un moderador lo aprueba a mano
    O->>G: Crea el evento y abre el check-in
    B->>O: Muestra su QR (@usuario)
    O->>G: Escanea el QR, elige qué hizo y firma
    G->>S: Ancla la huella en el contrato Soroban
    B->>G: Activa su perfil público
    R->>G: Busca @usuario o billetera
    G->>S: Relee los registros de la billetera
    G-->>R: "Las huellas coinciden con la red"
```

Para ver cada pantalla en acción, abre el [**recorrido paso a paso con capturas**](RECORRIDO.md).

## 👥 Roles

| Rol | Qué hace | Documentación |
| --- | --- | --- |
| 👩‍💻 **Builder** | Reúne huellas, vincula **una** billetera (permanente) y comparte su rastro. Gratis siempre | [Flujo del builder](docs/ROLES-Y-FLUJOS.md#2-builder-del-registro-a-un-rastro-verificable) |
| 🎟️ **Organizador** | Crea eventos, hace check-in con QR o `@usuario`, firma y ancla huellas, ofrece *perks*. Se aprueba a mano | [Flujo del organizador](docs/ROLES-Y-FLUJOS.md#3-organizador-de-la-solicitud-a-la-huella-firmada) |
| 🛡️ **Moderador** | Verifica y aprueba organizadores | [Moderación](docs/ROLES-Y-FLUJOS.md#7-moderador-aprobación-manual-de-organizadores) |
| 🔎 **Reclutador / agente** | Valida rastros en el navegador o por MCP con su agente de IA | [Validación](docs/ROLES-Y-FLUJOS.md#8-reclutador-validar-sin-confiar-en-genomap) |

## ✨ Qué lo hace especial

- 🔐 **Verificable sin confiar en nosotros.** El botón *Comprobar en Stellar* compara cada huella con la red; si algo difiere, **gana la red**.
- 🪪 **Check-in con tu `@usuario`.** Un QR (o escribir el usuario) en lugar de códigos hexadecimales ilegibles.
- 🌐 **Presencial u online.** Cada evento declara su formato; los perks pueden exigirlo.
- 🚪 **Check-in abierto o cerrado** por evento, controlado por el organizador.
- 🎁 **Perks por constancia.** Los organizadores premian a quienes siguen apareciendo; se calculan con las huellas que ya tienes y **no cuestan nada ni tocan la cadena**.
- 🤖 **Hecho para agentes de IA.** Un servidor **MCP** de solo lectura, con clave personal u OAuth, por rol y con límites.
- 🔒 **Privacidad por diseño.** Perfil privado por defecto; nada personal en la cadena; la billetera nunca firma en el check-in.
- 🌍 **Español e inglés**, tema claro y oscuro, accesible y responsivo (móvil primero).

## 🏗️ Arquitectura en una imagen

```mermaid
flowchart LR
    subgraph Cliente
        WEB["React + Vite<br/>(SPA)"]
        AG["Agente de IA"]
    end
    subgraph Servidor["Servidor Node"]
        API["Express 5<br/>+ Better Auth"]
        DB[("SQLite")]
        MCP["Servidor MCP<br/>solo lectura"]
    end
    SC["⛓️ Contrato Soroban<br/>Stellar Testnet"]

    WEB <--> API
    API <--> DB
    API -- "issue / set_organizer" --> SC
    API -. "records_of" .-> SC
    AG --> MCP -. "HTTP + clave/OAuth" .-> API
```

Diagramas de secuencia, modelo de datos, estados de una huella, control de acceso y despliegue, en [**docs/ARQUITECTURA.md**](docs/ARQUITECTURA.md).

## 🛠️ Tecnologías

| Capa | Tecnología |
| --- | --- |
| Interfaz | React 19, Vite 8, CSS con tokens de diseño, `jsQR` para el escáner |
| API | Node 22, Express 5, Better Auth, `node:sqlite` |
| Cadena | Stellar Testnet, contrato Soroban en **Rust**, `@stellar/stellar-sdk` |
| Billeteras | Freighter, firma manual SEP-53, WalletConnect (LOBSTR, Freighter Mobile) |
| Agentes | `@modelcontextprotocol/sdk` (stdio y HTTP), OAuth 2.1 con PKCE |
| Despliegue | Docker y Docker Compose detrás de un proxy (Traefik / Dokploy) |

## 🚀 Instrucciones para ejecutarlo

**Requisito:** Node.js 22.13 o superior.

```powershell
# Windows (PowerShell)
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd start
```

```bash
# Linux / macOS
cp -n .env.example .env
npm ci && npm test && npm run build && npm start
```

Abre <http://127.0.0.1:4173/>. Sin variables de Stellar, la app funciona **sin ledger** (las huellas se firman pero no se anclan). Para anclar en **Stellar Testnet** y crear el primer moderador, sigue la guía de [**Despliegue**](docs/DESPLIEGUE.md).

**Prueba rápida de los roles:**

1. Crea una cuenta de builder, elige un `@usuario` y vincula una billetera.
2. Crea otra cuenta, pide ser organizador y apruébala con la cuenta de moderador.
3. Como organizador, crea un evento, escribe el `@usuario` del builder (o escanea su QR) y firma una huella.
4. Como builder, activa tu perfil público y abre `/v/<tu-usuario>`.

## 🤖 Agentes de IA (MCP)

La **única** vía programática es el servidor MCP, con una clave personal por cuenta. Así cada agente usa un canal con rol, límite de uso y revocación propios.

| Rol | Herramientas |
| --- | --- |
| Reclutador | `search_builders`, `validate_builder`, `verify_builder` |
| Organizador | `list_events`, `event_marks` |
| Moderador | todas, más `list_organizers` y `platform_stats` |

```bash
claude mcp add --transport http genomap https://<tu-dirección-mcp>/mcp \
  --header "Authorization: Bearer gmk_..."
```

Guía completa, OAuth para Claude en la web y ejemplos: [**docs/MCP-Y-AGENTES.md**](docs/MCP-Y-AGENTES.md).

## 🗺️ Mapa de la documentación

Cada documento enlaza al resto con una barra de navegación al inicio y al final.

| Documento | Para qué sirve |
| --- | --- |
| [**README.md**](README.md) | Este documento: problema, solución, arquitectura e instrucciones |
| [**docs/ARQUITECTURA.md**](docs/ARQUITECTURA.md) | Componentes, flujos, modelo de datos, estados y despliegue (con diagramas Mermaid) |
| [**docs/ROLES-Y-FLUJOS.md**](docs/ROLES-Y-FLUJOS.md) | Qué hace cada rol, check-in, formato, perks y una historia de ejemplo |
| [**docs/MCP-Y-AGENTES.md**](docs/MCP-Y-AGENTES.md) | Servidor MCP: herramientas, conexión, autenticación y límites |
| [**docs/CONTRATO.md**](docs/CONTRATO.md) | Contrato Soroban: funciones, datos en cadena, TTL y pruebas |
| [**docs/SEGURIDAD.md**](docs/SEGURIDAD.md) | Modelo de confianza, controles, amenazas y limitaciones |
| [**docs/MODELO-DE-NEGOCIO.md**](docs/MODELO-DE-NEGOCIO.md) | Cómo se sostiene: gratis para builders, de pago para reclutadores a escala |
| [**docs/VISION.md**](docs/VISION.md) | Visión: ser el nexo entre comunidades, talento y empresas; datos que respaldan el problema |
| [**docs/DESPLIEGUE.md**](docs/DESPLIEGUE.md) | Instalación, variables de entorno, Docker Compose y Testnet |
| [**docs/DESARROLLO.md**](docs/DESARROLLO.md) | Mapa del código, pruebas, convenciones y cómo contribuir |
| [**RECORRIDO.md**](RECORRIDO.md) | Recorrido paso a paso con capturas reales de la app |
| [`contracts/attendance/README.md`](contracts/attendance/README.md) | Notas técnicas del contrato |
| [`design/DESIGN.md`](design/DESIGN.md) | Sistema de marca (documentos de diseño en inglés) |

## 📁 Estructura del repositorio

```text
genomap/
├── README.md · LICENSE · RECORRIDO.md
├── docs/                  documentación en español
├── server/                API, SQLite, Stellar, agentes (+ pruebas)
├── mcp/                   servidor MCP (stdio y HTTP)
├── web/src/               aplicación React
├── contracts/attendance/  contrato Soroban (Rust)
├── scripts/               verificación en Testnet
├── design/                sistema de marca
├── Dockerfile · docker-compose.yml · .env.example
└── odd/tasks/             historial de tareas
```

## 🧭 Estado y límites

- ✅ **Funciona de punta a punta** contra **Stellar Testnet**: las huellas se escriben en el contrato y se releen para verificar.
- 🧪 **Testnet** es una red de práctica que se reinicia periódicamente; nada aquí tiene valor real. **Mainnet no está soportado** todavía.
- 🚧 Pendiente: recuperación de cuenta, rechazar solicitudes desde la interfaz del moderador y un plan de extensión de TTL del contrato antes de producción.
- ⚠️ Un ancla demuestra que la plataforma registró la atestación de un **organizador aprobado**; no prueba por sí sola que la persona asistió. Por eso los organizadores se aprueban a mano. Detalles en [Seguridad](docs/SEGURIDAD.md).

## 🤝 Contribuir y licencia

Las contribuciones son bienvenidas: lee la [guía de desarrollo](docs/DESARROLLO.md#6-cómo-contribuir). El proyecto es **código abierto** bajo la [**licencia MIT**](LICENSE).

---

<div align="center">

**Genomap** · _Tu camino es tu prueba._ · [Arquitectura](docs/ARQUITECTURA.md) · [Roles](docs/ROLES-Y-FLUJOS.md) · [MCP](docs/MCP-Y-AGENTES.md) · [Contrato](docs/CONTRATO.md) · [Seguridad](docs/SEGURIDAD.md) · [Despliegue](docs/DESPLIEGUE.md) · [Desarrollo](docs/DESARROLLO.md) · [Negocio](docs/MODELO-DE-NEGOCIO.md) · [Visión](docs/VISION.md) · [Recorrido](RECORRIDO.md)

</div>
