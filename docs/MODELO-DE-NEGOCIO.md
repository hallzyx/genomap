# Modelo de negocio

Cómo Genomap puede sostenerse: **gratis para quienes construyen, de pago para quienes reclutan a gran escala**. Genomap es el puente verificable entre el talento y quienes lo buscan.

📍 Navegación: [README](../README.md) · [Arquitectura](ARQUITECTURA.md) · [Roles y flujos](ROLES-Y-FLUJOS.md) · [MCP y agentes](MCP-Y-AGENTES.md) · [Contrato](CONTRATO.md) · [Seguridad](SEGURIDAD.md) · [Despliegue](DESPLIEGUE.md) · [Desarrollo](DESARROLLO.md) · **Modelo de negocio** · [Visión](VISION.md)

> **Estado honesto:** este documento describe la estrategia y las hipótesis. **Hoy no hay cobros implementados.** Lo que sí existe en el producto, y es la base técnica del modelo, está marcado con ✅. Las cifras y precios se definirán con validación de mercado; aquí no se inventan.

---

## Índice

1. [Idea en una frase](#1-idea-en-una-frase)
2. [El problema de mercado](#2-el-problema-de-mercado)
3. [Quién paga y quién no](#3-quién-paga-y-quién-no)
4. [Propuesta de valor por actor](#4-propuesta-de-valor-por-actor)
5. [Fuentes de ingreso](#5-fuentes-de-ingreso)
6. [Cómo funciona el negocio](#6-cómo-funciona-el-negocio)
7. [Qué ya está construido para soportarlo](#7-qué-ya-está-construido-para-soportarlo)
8. [Privacidad y consentimiento: la regla de oro](#8-privacidad-y-consentimiento-la-regla-de-oro)
9. [Ventaja competitiva](#9-ventaja-competitiva)
10. [Hoja de ruta](#10-hoja-de-ruta)
11. [Riesgos y cómo se mitigan](#11-riesgos-y-cómo-se-mitigan)

---

## 1. Idea en una frase

> **Los builders construyen su rastro gratis; los reclutadores pagan por descubrirlo, filtrarlo y verificarlo a escala, sin llamar a nadie.**

Genomap actúa como **intermediario de confianza** (*broker*) entre dos lados: **talento que quiere visibilidad** y **reclutadores que necesitan verificar rápido**.

## 2. El problema de mercado

| Lado | Dolor hoy |
| --- | --- |
| **Builders** | Sus logros viven en capturas y PDFs; nadie puede comprobarlos, así que **pasan desapercibidos** |
| **Reclutadores y patrocinadores** | Buscar y verificar talento en la comunidad Web3 / Stellar es **lento, manual y poco fiable**: hay que escribir a cada organizador |
| **Organizadores** | Sus eventos dejan de tener rastro; no pueden premiar de forma sostenida a su comunidad |

Genomap resuelve la verificación (huellas firmadas y ancladas en Stellar) y la monetiza donde hay **volumen y valor**: del lado de quien contrata.

## 3. Quién paga y quién no

```mermaid
flowchart LR
    B["👩‍💻 Builders<br/>GRATIS siempre"]:::free
    O["🎟️ Organizadores<br/>Gratis (hoy)"]:::free
    R["🔎 Reclutadores y empresas<br/>DE PAGO a escala"]:::paid
    G["Genomap<br/>puente de talento"]:::core

    B -- "construyen su rastro<br/>y ganan visibilidad" --> G
    O -- "emiten huellas verificables" --> G
    G -- "búsqueda, verificación<br/>y acceso por agentes (MCP)" --> R
    R -- "suscripción / uso" --> G

    classDef free fill:#FFF3EA,stroke:#FF6A2B,color:#14121F;
    classDef paid fill:#14121F,stroke:#F2B84B,color:#F5F0E6;
    classDef core fill:#4A1C3A,stroke:#FF6A2B,color:#F5F0E6;
```

| Quién | Paga | Qué obtiene |
| --- | :---: | --- |
| **Builder** | ❌ nunca | Cuenta, rastro, perfil público opcional, perks, **revisar su propio perfil por usuario sin costo** |
| **Cualquier persona** | ❌ | Consultar un perfil público puntual desde el navegador (validador abierto) |
| **Organizador** | ❌ (hoy) | Check-in, huellas ancladas, perks |
| **Reclutador / empresa / patrocinador** | ✅ a gran escala | Búsqueda y filtrado masivo, verificación en lote, acceso por agente de IA, volumen y límites ampliados |

La regla: **lo individual es gratuito; lo masivo es el producto.**

## 4. Propuesta de valor por actor

- **Builder:** visibilidad ante quien contrata, un rastro que viaja con él y no depende de nadie, y beneficios (*perks*) por su constancia.
- **Reclutador:** descubrir talento ya **verificado** y comprobarlo contra la red en segundos; sin cadenas de correos ni capturas dudosas. Con su agente de IA puede preguntar *"¿quién ganó un hackatón de Stellar en Perú?"* y recibir respuestas respaldadas por la cadena.
- **Organizador:** su comunidad queda reconocida de forma permanente y puede premiarla con perks.
- **Ecosistema (Stellar):** más actividad on-chain legible y reputación portable para builders.

## 5. Fuentes de ingreso

| # | Fuente | Descripción | Estado |
| --- | --- | --- | --- |
| 1 | **Suscripción de reclutadores / empresas** | Acceso a búsqueda y filtrado masivo de perfiles públicos verificados, con paneles y exportación | Hipótesis |
| 2 | **Acceso por agentes (MCP) con planes por uso** | Cada agente se conecta con una clave personal por cuenta, con rol y límite de uso; planes con más volumen por minuto o al mes | ✅ base técnica construida (claves, roles, límites) |
| 3 | **Verificación en lote** | Comprobar contra Stellar cientos de rastros a la vez (hoy `verify_builder` se ejecuta uno por uno) | Hipótesis |
| 4 | **Patrocinio de perks y eventos** | Empresas que financian perks o aparecen ligadas a eventos y comunidades | Hipótesis, a validar |
| 5 | **Servicios para organizadores** *(futuro)* | Analítica de comunidad y herramientas avanzadas de perks para organizadores grandes | Hipótesis, a validar |

> Mientras no haya validación con reclutadores reales, **las fuentes 1 a 3 son la prioridad** y las demás son opciones de expansión.

## 6. Cómo funciona el negocio

```mermaid
flowchart TB
    subgraph Oferta["Lado de la oferta (gratis)"]
        E["Eventos y organizadores aprobados"] --> H["Huellas firmadas y ancladas en Stellar"]
        H --> P["Rastros públicos<br/>(solo si el builder lo activa)"]
    end
    P --> D["📚 Base de talento verificado"]
    subgraph Demanda["Lado de la demanda (de pago)"]
        D --> S["Búsqueda y filtros"]
        D --> V["Verificación contra la red"]
        D --> M["Agentes de IA por MCP"]
    end
    S --> I["💰 Ingresos"]
    V --> I
    M --> I
    I --> C["Reinversión: más eventos,<br/>más organizadores, mejor producto"]
    C --> E
```

**Efecto red:** más organizadores → más huellas verificadas → más builders con rastro → más valor para el reclutador → más ingresos → más incentivo para sumar organizadores. Es un mercado de dos lados donde **la oferta (el talento) llega gratis** y se monetiza la demanda.

## 7. Qué ya está construido para soportarlo

| Pieza del negocio | Qué existe hoy |
| --- | --- |
| Identidad de reclutador | ✅ Cuentas con rol de reclutador y acceso al validador y a las herramientas de búsqueda |
| Canal único y medible | ✅ **MCP como única vía programática**: una clave personal por cuenta (`gmk_…`) u OAuth, con rol, **límite de uso** (120 solicitudes/min por cuenta) y revocación |
| Restricción de acceso | ✅ Los endpoints de datos no son públicos: exigen clave de agente o la propia web con cookie firmada |
| Búsqueda de talento | ✅ `search_builders` con filtro por tipo de huella; `validate_builder` y `verify_builder` |
| Verificación independiente | ✅ Comprobación contra el contrato Soroban en Stellar |
| Gratuidad para el builder | ✅ Registro, rastro, perfil público y perks sin costo |
| Cobro, planes y facturación | ❌ **Aún no implementado** |
| Panel de uso por cliente | ❌ Aún no implementado |

Ver el detalle técnico en [MCP y agentes](MCP-Y-AGENTES.md#1-por-qué-solo-mcp).

## 8. Privacidad y consentimiento: la regla de oro

Genomap **no vende datos personales de personas que no lo hayan decidido**. El modelo se apoya en lo siguiente:

1. **El perfil es privado por defecto.** Solo entra a la base de talento consultable quien **activa su perfil público**, y puede desactivarlo cuando quiera.
2. **Lo que se ofrece es acceso a rastros verificados y públicos, no una venta de datos ocultos.** Nombres, correos y biografías no van a la cadena, y los correos no se exponen al reclutador.
3. **Control del builder:** decide si aparece, y **quién se ve** es siempre una decisión suya.
4. **Transparencia:** el builder puede ver su propio perfil tal como lo ve un reclutador, sin costo.
5. **Cumplimiento:** antes de comercializar a gran escala hay que revisar la normativa de protección de datos aplicable (por ejemplo, la ley de protección de datos personales del Perú y las equivalentes en la región) y redactar términos y política de privacidad con asesoría legal. **Pendiente.**

> Por eso conviene presentar el modelo como **"acceso verificado a talento que decidió ser visible"** y no como "venta de datos": es más fiel al producto, más confiable para los builders y más fácil de defender ante organizadores y reguladores.

## 9. Ventaja competitiva

- **Verificación independiente:** el reclutador no tiene que confiar en Genomap; puede contrastar con Stellar y *gana la red*.
- **Datos que no se pueden maquillar:** las huellas las firman organizadores aprobados a mano y quedan ancladas.
- **Nativo para agentes de IA:** el acceso por MCP hace que un agente consulte y verifique directamente, un canal natural para que el reclutador pague por uso.
- **Comunidad Stellar / Latinoamérica:** enfoque en un ecosistema concreto antes de abrirse a más.
- **Costo de cambiar para el builder:** su rastro y su billetera anclada son valiosos y portables, lo que incentiva a quedarse.

## 10. Hoja de ruta

```mermaid
timeline
    title Del piloto al negocio
    Hoy : Piloto funcional en Stellar Testnet
        : Builders gratis
        : MCP con claves, roles y límites
    Siguiente : Validar con reclutadores reales
              : Definir planes y precios
              : Panel de uso por cliente
    Después : Cobro y facturación
            : Verificación en lote
            : Mainnet y plan de TTL del contrato
    Futuro : Patrocinio de perks y eventos
           : Servicios para organizadores
           : Más comunidades y regiones
```

## 11. Riesgos y cómo se mitigan

| Riesgo | Mitigación |
| --- | --- |
| **Problema del huevo y la gallina:** sin talento verificado no hay reclutadores, y viceversa | Empezar por una comunidad concreta (Stellar, Perú y Latinoamérica), con organizadores aliados que emitan huellas desde el primer evento |
| **Confianza en los organizadores** | Aprobación manual y verificación externa; trazabilidad on-chain de quién firmó cada huella |
| **Privacidad y normativa** | Perfil privado por defecto, consentimiento explícito, nada personal en la cadena, revisión legal antes de cobrar |
| **Escalar la aprobación manual** | Herramientas para el moderador y reglas para delegar a organizadores de confianza |
| **Dependencia de una red** | El contrato es portable; hoy solo Testnet, con plan de Mainnet y de extensión de TTL |
| **Disposición a pagar sin validar** | Entrevistas y pilotos con reclutadores antes de fijar precios |
| **Abuso del acceso** | Claves personales revocables y límites por cuenta (✅ ya existen); registro y panel de uso por cliente, por implementar |

---

⬅️ [Despliegue](DESPLIEGUE.md) · [README](../README.md) · ➡️ [Desarrollo](DESARROLLO.md)
