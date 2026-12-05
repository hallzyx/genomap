# Arquitectura de Genomap

> **Tu camino es tu prueba.** Esta guía explica cómo está construido Genomap, qué vive en la base de datos, qué vive en la cadena y por qué.

📍 Navegación: [README](../README.md) · **Arquitectura** · [Roles y flujos](ROLES-Y-FLUJOS.md) · [MCP y agentes](MCP-Y-AGENTES.md) · [Contrato](CONTRATO.md) · [Seguridad](SEGURIDAD.md) · [Despliegue](DESPLIEGUE.md) · [Desarrollo](DESARROLLO.md) · [Recorrido](../RECORRIDO.md) · [Modelo de negocio](MODELO-DE-NEGOCIO.md) · [Visión](VISION.md)

---

## Índice

1. [Visión general](#1-visión-general)
2. [Contexto del sistema](#2-contexto-del-sistema)
3. [Componentes](#3-componentes)
4. [Decisión clave: qué va en la cadena y qué no](#4-decisión-clave-qué-va-en-la-cadena-y-qué-no)
5. [Flujo: una huella nace y se ancla en Stellar](#5-flujo-una-huella-nace-y-se-ancla-en-stellar)
6. [Flujo: verificar un rastro](#6-flujo-verificar-un-rastro)
7. [Flujo: un agente de IA consulta por MCP](#7-flujo-un-agente-de-ia-consulta-por-mcp)
8. [Modelo de datos](#8-modelo-de-datos)
9. [Ciclo de vida de una huella](#9-ciclo-de-vida-de-una-huella)
10. [Control de acceso por rol](#10-control-de-acceso-por-rol)
11. [Despliegue](#11-despliegue)
12. [Estructura del código](#12-estructura-del-código)
13. [Decisiones de diseño y límites conocidos](#13-decisiones-de-diseño-y-límites-conocidos)

---

## 1. Visión general

Genomap es una aplicación web de **una sola página (React)** servida por un **único servidor Node (Express)** del mismo origen que la API. Guarda la información de las personas en **SQLite** y ancla en la **red Stellar** (contrato Soroban) una versión mínima y verificable de cada huella. Los agentes de IA entran por un **servidor MCP** separado, de solo lectura.

| Capa | Tecnología | Responsabilidad |
| --- | --- | --- |
| Interfaz | React 19 + Vite 8 | Landing, panel por rol, validador público, escáner de QR |
| API | Express 5 + Better Auth | Cuentas, roles, eventos, check-in, perks, validador |
| Datos | SQLite (`node:sqlite`) | Identidad, eventos, huellas, perks y claves de agentes |
| Cadena | Soroban (Rust) en Stellar Testnet | Registro público, legible e inalterable de cada huella |
| Agentes | `@modelcontextprotocol/sdk` | Acceso de solo lectura por rol, con clave personal u OAuth |

## 2. Contexto del sistema

Quién habla con quién. Las flechas punteadas son accesos de solo lectura.

```mermaid
flowchart LR
    B["👩‍💻 Builder"]:::persona
    O["🎟️ Organizador"]:::persona
    M["🛡️ Moderador"]:::persona
    R["🔎 Reclutador"]:::persona
    A["🤖 Agente de IA<br/>(Claude, Codex…)"]:::persona

    subgraph Genomap["Genomap"]
        WEB["Web (React)<br/>SPA"]
        API["API (Express)<br/>mismo origen"]
        MCP["Servidor MCP<br/>solo lectura"]
        DB[("SQLite<br/>identidad y huellas")]
    end

    SC["⛓️ Contrato Soroban<br/>Stellar Testnet"]:::cadena
    WAL["👛 Billetera Stellar<br/>(Freighter, LOBSTR…)"]:::ext

    B --> WEB
    O --> WEB
    M --> WEB
    R --> WEB
    WEB <--> API
    API <--> DB
    API -- "issue / set_organizer" --> SC
    API -. "records_of (lectura)" .-> SC
    B -. "firma SEP-53" .-> WAL
    WAL -. "prueba de propiedad" .-> WEB
    A --> MCP
    R --> A
    MCP -. "HTTP + clave u OAuth" .-> API

    classDef persona fill:#FFF3EA,stroke:#FF6A2B,color:#14121F;
    classDef cadena fill:#14121F,stroke:#F2B84B,color:#F5F0E6;
    classDef ext fill:#EDE6D8,stroke:#5B5A8A,color:#14121F;
```

## 3. Componentes

```mermaid
flowchart TB
    subgraph Cliente["Navegador · web/src"]
        UI["Páginas por rol<br/>Landing · Home · Organizer · Perks · Validate · Moderator · Account"]
        LIB["lib/: api · session · i18n · scanner (jsQR)<br/>freighter · walletconnect · trail"]
    end

    subgraph Servidor["Servidor Node · server/"]
        APP["app.js<br/>rutas, middleware, límites"]
        AUTH["auth.js<br/>Better Auth (correo + contraseña)"]
        STORE["store.js<br/>consultas SQLite"]
        AGENT["agent.js<br/>claves gmk_ y OAuth gmo_"]
        CHAIN["stellar.js<br/>adaptador de Soroban"]
        CLI["stellar-cli.js<br/>firma con alias (solo local)"]
    end

    subgraph MCPSVC["Servicio MCP · mcp/"]
        TOOLS["tools.js<br/>herramientas por rol"]
        IDX["index.js<br/>stdio o HTTP /mcp"]
    end

    subgraph Cadena["Contrato · contracts/attendance (Rust)"]
        CT["set_organizer · issue<br/>record_count · records_of"]
    end

    UI --> LIB --> APP
    APP --> AUTH
    APP --> STORE
    APP --> AGENT
    APP --> CHAIN
    CHAIN --> CLI
    CHAIN --> CT
    IDX --> TOOLS
    TOOLS -- "HTTP" --> APP
```

| Componente | Archivo | Qué hace |
| --- | --- | --- |
| Rutas y seguridad HTTP | [`server/app.js`](../server/app.js) | Todas las rutas `/api`, límites de uso, comprobación de `Host`, puerta del validador, OAuth |
| Almacén | [`server/store.js`](../server/store.js) | Esquema SQLite, migraciones por `addColumn`, reglas de perks, huellas y compromisos |
| Autenticación | [`server/auth.js`](../server/auth.js) | Better Auth con correo y contraseña; los registros nunca otorgan rol de organizador ni de moderador |
| Agentes | [`server/agent.js`](../server/agent.js) | Claves personales y OAuth 2.1 con PKCE; solo se guardan hashes |
| Cadena | [`server/stellar.js`](../server/stellar.js) | Construye, firma, envía y relee transacciones Soroban; valida la red |
| MCP | [`mcp/index.js`](../mcp/index.js), [`mcp/tools.js`](../mcp/tools.js) | Herramientas de solo lectura según el rol de quien se conecta |
| Contrato | [`contracts/attendance/src/lib.rs`](../contracts/attendance/src/lib.rs) | Registro de huellas por billetera, escribe solo el administrador |

## 4. Decisión clave: qué va en la cadena y qué no

Una huella se guarda **dos veces con propósitos distintos**:

| Dato | SQLite (fuera de la cadena) | Contrato Soroban (en la cadena) |
| --- | :---: | :---: |
| Nombre, correo, biografía | ✅ | ❌ nunca |
| Nombre de usuario | ✅ | ❌ |
| Título del evento y fecha | ✅ | ✅ |
| Tipo de huella (asistió, ganó, staff, ponente) | ✅ | ✅ |
| Billetera de la persona | ✅ | ✅ (es la clave del registro) |
| Identificador del organizador | ✅ | ✅ |
| **Compromiso** (SHA-256 del registro completo + nonce) | ✅ | ✅ |
| Momento en que se anclaron | ✅ | ✅ (tiempo del ledger) |

**Por qué así.** La cadena aporta lo que una base de datos no puede: nadie, ni Genomap, puede reescribir un registro sin que se note. La base de datos conserva lo privado. El **compromiso** (hash) une ambos mundos: si alguien altera el registro fuera de la cadena, el hash ya no coincide con el que está anclado y la verificación lo marca. **Si hay discrepancia, gana la red.**

> El ancla demuestra que *la plataforma registró la atestación de un organizador aprobado*. No demuestra por sí sola que la persona haya asistido: esa confianza la aporta la aprobación manual del organizador (ver [Seguridad](SEGURIDAD.md)).

## 5. Flujo: una huella nace y se ancla en Stellar

```mermaid
sequenceDiagram
    autonumber
    actor B as Builder
    actor O as Organizador
    participant W as Web (React)
    participant A as API (Express)
    participant D as SQLite
    participant C as Contrato Soroban

    B->>W: Muestra su QR (@usuario)
    O->>W: Escanea el QR o escribe el @usuario
    W->>A: POST /api/events/:id/attendance {username, kind}
    A->>A: ¿Check-in abierto? ¿Rol organizador aprobado?
    A->>D: Busca al builder por usuario (sin distinguir mayúsculas)
    A->>D: Inserta huella firmada + nonce + compromiso (SHA-256)
    A-->>W: 201 · huella "firmada" (aún sin ancla)
    W->>A: POST /api/credentials/:id/anchor
    A->>C: set_organizer (una sola vez por organizador)
    A->>C: issue(billetera, organizador, tipo, evento, fecha, compromiso)
    C-->>A: hash de la transacción
    A->>D: Guarda hash y contractId
    A-->>W: Huella "on-chain" con enlace al explorador
```

Puntos importantes del flujo:

- **El organizador no firma con su billetera.** La firma es del servidor con la cuenta emisora de la plataforma (Testnet); la persona nunca ve una solicitud de billetera al hacer check-in.
- **Check-in abierto o cerrado.** Cada evento tiene `checkinOpen`. Con el check-in cerrado, el servidor responde `409 checkin_closed`.
- **Sin duplicados.** Existe un índice único `(evento, persona, tipo)`; repetir la misma huella se rechaza.
- **Sin billetera, sin ancla.** Si la persona aún no vinculó billetera, la huella queda *firmada* y se puede anclar después.
- **Reintento.** Si Stellar falla, la huella sigue firmada y el organizador puede volver a intentar.

## 6. Flujo: verificar un rastro

```mermaid
sequenceDiagram
    autonumber
    actor R as Reclutador
    participant W as Web
    participant A as API
    participant D as SQLite
    participant C as Contrato Soroban

    R->>W: Busca @usuario o dirección G…
    W->>A: GET /api/validate/:consulta (cookie firmada gm_v)
    A->>D: Perfil público + huellas
    A-->>W: Rastro con etiquetas de confianza
    R->>W: Pulsa "Comprobar en Stellar"
    W->>A: GET /api/validate/:consulta/verify
    A->>C: records_of(billetera) paginado
    C-->>A: Registros de la cadena
    A->>A: Compara compromiso por compromiso
    A-->>W: "Coincide" o lista de huellas que no coinciden
```

El resultado distingue **cuatro estados** de una huella, cada uno con forma e icono propios (nunca solo color):

| Estado | Significado |
| --- | --- |
| Anclada (*on-chain*) | Firmada por un organizador y escrita en Stellar |
| Anclando (*weaving*) | La transacción está en camino |
| Firmada (*signed*) | Registrada en Genomap, pendiente de ancla |
| No coincide | La base de datos y la red difieren; **prevalece la red** |

## 7. Flujo: un agente de IA consulta por MCP

```mermaid
sequenceDiagram
    autonumber
    actor U as Persona
    participant AG as Agente (Claude, Codex…)
    participant M as Servidor MCP (/mcp)
    participant A as API (Express)
    participant C as Stellar

    U->>A: Cuenta → "Conectar un agente de IA" (emite clave gmk_ u OAuth)
    U->>AG: Pega la dirección MCP y la clave
    AG->>M: Llamada a una herramienta + Authorization: Bearer
    M->>A: GET /api/agent/whoami (resuelve cuenta y rol)
    A-->>M: Rol: reclutador | organizador | moderador
    M->>M: ¿La herramienta existe para ese rol?
    M->>A: GET /api/validate/… o /api/agent/… (con la clave)
    A->>C: (solo verify_builder) records_of
    A-->>M: Datos
    M-->>AG: Respuesta de solo lectura
```

El detalle de herramientas, autenticación y límites está en [MCP y agentes](MCP-Y-AGENTES.md).

## 8. Modelo de datos

```mermaid
erDiagram
    USER ||--|| PILOT_PROFILE : "tiene"
    PILOT_PROFILE ||--o{ PILOT_EVENT : "organiza"
    PILOT_EVENT ||--o{ PILOT_CREDENTIAL : "origina"
    PILOT_PROFILE ||--o{ PILOT_CREDENTIAL : "recibe (learnerId)"
    PILOT_PROFILE ||--o{ PILOT_CREDENTIAL : "emite (issuerId)"
    PILOT_PROFILE ||--o{ PILOT_PERK : "ofrece"
    PILOT_PERK ||--o{ PILOT_PERK_CLAIM : "se reclama"
    PILOT_PROFILE ||--o{ PILOT_PERK_CLAIM : "reclama"
    USER ||--o| AGENT_KEY : "una clave"

    PILOT_PROFILE {
        text userId PK
        text username "único, sin distinguir mayúsculas"
        text code "código de check-in (respaldo)"
        text address "billetera, única y permanente"
        text organizerStatus "none | pending | approved"
        int  moderator
        int  recruiter
        text shareToken "perfil público"
    }
    PILOT_EVENT {
        text id PK
        text ownerId FK
        text title
        text eventDate
        text format "in_person | online | nulo"
        int  checkinOpen "1 abierto, 0 cerrado"
    }
    PILOT_CREDENTIAL {
        text id PK
        text kind "attendance | winner | staff | speaker"
        text eventId FK
        text learnerId FK
        text issuerId FK
        text nonce
        text commitment "SHA-256, único"
        text hash "transacción Stellar"
        text contractId
    }
    PILOT_PERK {
        text id PK
        text title
        text rules "1 a 3 requisitos (JSON)"
        int  claimLimit
        int  active
    }
    PILOT_PERK_CLAIM {
        text perkId PK
        text userId PK
        text code "código de canje"
    }
    AGENT_KEY {
        text userId PK
        text hash "solo el hash"
    }
```

Los perks **no tocan la cadena**: se calculan a partir de las huellas que la persona ya tiene.

## 9. Ciclo de vida de una huella

```mermaid
stateDiagram-v2
    [*] --> Firmada: el organizador firma<br/>(check-in)
    Firmada --> Anclando: POST /credentials/:id/anchor
    Anclando --> Anclada: transacción confirmada
    Anclando --> Firmada: falla de red<br/>(se puede reintentar)
    Anclada --> Anclada: verificación contra Stellar
    Anclada --> NoCoincide: la red difiere de la base
    NoCoincide --> [*]: prevalece la red
    Anclada --> [*]
```

## 10. Control de acceso por rol

| Capacidad | Builder | Organizador | Moderador | Reclutador (cuenta / agente) | Visitante |
| --- | :---: | :---: | :---: | :---: | :---: |
| Ver su rastro y su QR | ✅ | ✅ | — | — | — |
| Vincular billetera (permanente) | ✅ | ✅ | — | — | — |
| Crear eventos, abrir/cerrar check-in | — | ✅ | — | — | — |
| Firmar y anclar huellas | — | ✅ | — | — | — |
| Crear y archivar perks | — | ✅ (los suyos) | ✅ (todos) | — | — |
| Reclamar perks | ✅ | ✅ | ❌ | — | — |
| Aprobar organizadores | — | — | ✅ | — | — |
| Validar rastros públicos | ✅ | ✅ | ✅ | ✅ | ✅ (con la web) |
| Consultar por MCP | — | sus eventos | todo | perfiles públicos | ❌ |

El registro de una cuenta **nunca** concede rol de organizador ni de moderador. El primer moderador se crea por línea de comandos o por variables de entorno (ver [Despliegue](DESPLIEGUE.md)).

## 11. Despliegue

```mermaid
flowchart LR
    I(("🌐 Internet")) --> P["Proxy inverso con HTTPS<br/>(Traefik / Dokploy)"]
    P -- "genomap.arroz.dev" --> APP["app :4173<br/>web + API"]
    P -- "/mcp (opcional)" --> MCP["mcp :4174<br/>servidor MCP"]
    MCP -- "red privada<br/>http://app:4173" --> APP
    APP --- V[("Volumen genomap-data<br/>SQLite")]
    APP -- "HTTPS" --> RPC["RPC oficial de<br/>Stellar Testnet"]
```

- Una sola imagen Docker (`Dockerfile`, Node 22) para ambos servicios.
- El contenedor **no publica puertos**: el proxy llega por la red interna.
- La comprobación de salud usa `/api/health` por el host interno `app:4173`.
- El volumen `genomap-data` conserva cuentas y huellas entre despliegues.

Guía completa: [Despliegue](DESPLIEGUE.md).

## 12. Estructura del código

```text
genomap/
├── README.md                 ← punto de entrada
├── LICENSE                   ← MIT
├── RECORRIDO.md            ← recorrido con capturas reales
├── docs/                     ← documentación (esta carpeta)
│   ├── ARQUITECTURA.md
│   ├── ROLES-Y-FLUJOS.md
│   ├── MCP-Y-AGENTES.md
│   ├── CONTRATO.md
│   ├── SEGURIDAD.md
│   ├── DESPLIEGUE.md
│   ├── DESARROLLO.md
│   └── walkthrough/          ← capturas del recorrido
├── server/                   ← API Express, SQLite, Stellar, agentes (+ pruebas)
├── mcp/                      ← servidor MCP (stdio y HTTP)
├── web/src/                  ← SPA React: páginas, librerías, estilos
├── contracts/attendance/     ← contrato Soroban en Rust
├── scripts/verify-testnet.js ← despliegue y verificación en Testnet
├── design/                   ← sistema de marca (en inglés)
├── Dockerfile · docker-compose.yml · .env.example
└── odd/tasks/                ← historial de tareas de diseño y producto
```

## 13. Decisiones de diseño y límites conocidos

| Decisión | Motivo |
| --- | --- |
| Servidor único del mismo origen para web y API | Menos superficie de ataque, cookies `SameSite` sin CORS |
| La billetera se vincula **una sola vez y para siempre** | Evita que una huella cambie de dueño; la pantalla se ralentiza a propósito |
| Firma de propiedad por mensaje (SEP-53) | La persona demuestra que controla la billetera sin mover dinero ni entregar frases secretas |
| El servidor firma las transacciones, no el organizador | El organizador no necesita billetera ni gastar comisiones |
| MCP como única vía programática | Un solo canal con rol, límite de uso y control de claves |
| Perks calculados fuera de la cadena | Cero costo por consulta y cero datos nuevos en la cadena |
| Nombre de usuario como identificador del check-in | Más legible y memorable que un código hexadecimal |

Límites conocidos: solo **Stellar Testnet** (no Mainnet), sin recuperación de cuenta, el moderador aprueba pero aún no rechaza desde la interfaz, y la caducidad (TTL) de las entradas del contrato requiere un plan de extensión antes de producción (ver [Contrato](CONTRATO.md)).

---

⬅️ [README](../README.md) · ➡️ [Roles y flujos](ROLES-Y-FLUJOS.md)
