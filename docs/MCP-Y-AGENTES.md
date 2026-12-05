# MCP y agentes de IA

Genomap puede ser leído por agentes de IA (Claude, Claude Code, Codex…) a través de un servidor **MCP** ([Model Context Protocol](https://modelcontextprotocol.io)) de **solo lectura**. Esta es la **única** vía programática de acceso: no hay una API REST pública.

📍 Navegación: [README](../README.md) · [Arquitectura](ARQUITECTURA.md) · [Roles y flujos](ROLES-Y-FLUJOS.md) · **MCP y agentes** · [Contrato](CONTRATO.md) · [Seguridad](SEGURIDAD.md) · [Despliegue](DESPLIEGUE.md) · [Desarrollo](DESARROLLO.md) · [Modelo de negocio](MODELO-DE-NEGOCIO.md) · [Visión](VISION.md)

---

## Índice

1. [Por qué solo MCP](#1-por-qué-solo-mcp)
2. [Quién puede hacer qué](#2-quién-puede-hacer-qué)
3. [Herramientas](#3-herramientas)
4. [Cómo conectarse](#4-cómo-conectarse)
5. [Autenticación y límites](#5-autenticación-y-límites)
6. [Cómo se protegen los endpoints internos](#6-cómo-se-protegen-los-endpoints-internos)
7. [Ejemplo de conversación](#7-ejemplo-de-conversación)
8. [Despliegue del servicio MCP](#8-despliegue-del-servicio-mcp)

---

## 1. Por qué solo MCP

Centralizar el acceso en una conexión MCP con **una clave personal por cuenta** permite que cada agente use un canal único, con **rol**, **límite de uso** y **revocación** propios, y que ese consumo pueda medirse y, en el futuro, monetizarse. Las rutas REST internas (`/api/validate/…`, `/api/agent/…`) **no son una API pública**.

```mermaid
flowchart LR
    AG["🤖 Agente"] -- "MCP + clave gmk_ / OAuth" --> M["Servidor MCP"]
    M -- "HTTP interno" --> A["API Genomap"]
    X["curl / script anónimo"] -. "401 key_required" .-> A
    WEB["Web de Genomap"] -- "cookie firmada gm_v" --> A
```

## 2. Quién puede hacer qué

Cada agente se conecta **como una cuenta de Genomap**, y el rol de esa cuenta decide qué herramientas existen.

| Rol | Cómo se obtiene el acceso | Herramientas |
| --- | --- | --- |
| **Reclutador** | *Cuenta → Conectar un agente de IA → "Soy reclutador"* | `search_builders`, `validate_builder`, `verify_builder` (solo perfiles públicos) |
| **Organizador** | Organizador aprobado | `list_events`, `event_marks` (solo sus eventos) |
| **Moderador** | Cuenta de moderador | Todas las anteriores sin restricción, más `list_organizers` y `platform_stats` |

Todas las herramientas están marcadas como **de solo lectura**: un agente nunca firma ni modifica nada.

## 3. Herramientas

| Herramienta | Entrada | Devuelve |
| --- | --- | --- |
| `search_builders` | `text?`, `kind?` (`attendance` \| `winner` \| `staff` \| `speaker`), `limit?` (1–50) | Builders con perfil público, filtrables por parte del nombre o por tipo de huella |
| `validate_builder` | `query` (`@usuario` o dirección `G…`) | Nombre, billetera, red, resumen y huellas del rastro público |
| `verify_builder` | `query` | Veredicto contra Stellar: `match`, huellas faltantes en cadena o solo locales, contrato y fecha de la comprobación |
| `list_events` | — | Eventos (propios, o todos si es moderador) con cuántas huellas tiene cada uno y cuántas están en Stellar |
| `event_marks` | `eventId` (UUID) | Huellas firmadas en un evento: quién, tipo, cuándo y si están en la cadena |
| `list_organizers` | — | Organizadores aprobados y solicitudes pendientes |
| `platform_stats` | — | Totales: cuentas, perfiles públicos, billeteras, organizadores, eventos y huellas |

`verify_builder` consulta Stellar en **cada** llamada.

## 4. Cómo conectarse

Ambas opciones salen de **Cuenta → Conectar un agente de IA**.

### Opción A — Clave personal (terminales e IDE)

Una clave `gmk_…` por cuenta, mostrada **una sola vez**, reemplazada al rotarla y revocable. Solo se guarda su hash.

**Claude Code**

```bash
claude mcp add --transport http genomap https://<tu-dirección-mcp>/mcp \
  --header "Authorization: Bearer gmk_..."
```

**Codex** — en `~/.codex/config.toml`:

```toml
[mcp_servers.genomap]
url = "https://<tu-dirección-mcp>/mcp"
bearer_token_env_var = "GENOMAP_API_KEY"
```

### Opción B — OAuth (Claude en la web o el escritorio)

Flujo de código de autorización con **PKCE** y registro dinámico de clientes. En Claude: **Ajustes → Conectores → Añadir conector personalizado**, pega la dirección MCP e inicia sesión. Sin clave ni terminal. Revocar el acceso en *Cuenta* también cierra estas sesiones.

### Opción C — Local (stdio)

Para clientes que lanzan el servidor ellos mismos. La variable `GENOMAP_API_KEY` es **obligatoria**: sin ella el servidor se niega a iniciar.

```json
{
  "mcpServers": {
    "genomap": {
      "command": "node",
      "args": ["/ruta/a/genomap/mcp/index.js"],
      "env": {
        "GENOMAP_URL": "https://genomap.arroz.dev",
        "GENOMAP_API_KEY": "gmk_..."
      }
    }
  }
}
```

## 5. Autenticación y límites

| Mecanismo | Detalle |
| --- | --- |
| Clave personal | Prefijo `gmk_`, una por cuenta, solo se almacena su hash SHA-256 |
| OAuth | Código + PKCE; tokens de acceso `gmo_` de 1 hora y de refresco de 30 días; el código de autorización dura 5 minutos |
| Redirecciones | Solo `https`, o `http` en `localhost`/`127.0.0.1`/`[::1]` |
| Límite por cuenta | **120 solicitudes por minuto** |
| Sin credencial válida | `401` con cabecera `WWW-Authenticate` que apunta a `/.well-known/oauth-protected-resource` |

La app publica `/.well-known/oauth-authorization-server` y `/.well-known/oauth-protected-resource` para que los conectores descubran el inicio de sesión.

## 6. Cómo se protegen los endpoints internos

```mermaid
flowchart TB
    Q["Solicitud a /api/validate/…"] --> T{"¿Cabecera Bearer?"}
    T -- "Sí" --> K{"¿Clave válida y rol<br/>reclutador o moderador?"}
    K -- "No" --> E1["401 invalid_token<br/>403 role_required"]
    K -- "Sí" --> L1{"¿Menos de 120/min?"}
    T -- "No" --> V{"¿Cookie gm_v firmada,<br/>Host propio y same-origin?"}
    V -- "No" --> E2["401 key_required"]
    V -- "Sí" --> L2{"¿Menos de 40/min<br/>por dirección?"}
    L1 -- "Sí" --> OK["✅ Responde"]
    L2 -- "Sí" --> OK
    L1 -- "No" --> E3["429 rate_limited"]
    L2 -- "No" --> E3
```

- `/api/agent/…` exige siempre una clave de agente.
- `/api/validate/…` responde solo a una clave de reclutador o moderador, **o** a la propia web, que recibe una cookie firmada de corta vida (`gm_v`, 12 h, `HttpOnly`, `SameSite=Strict`) al cargar la aplicación.
- Un `curl` sin credenciales recibe `401 key_required`.
- Limitación honesta: como el validador debe seguir siendo usable por visitantes anónimos en la web, la cookie firmada y el límite por dirección **encarecen** el abuso pero no lo cierran del todo; cerrarlo exigiría pedir cuenta también en la web. Los enlaces de perfil compartido (`/api/public/:token`) se mantienen abiertos a propósito.

## 7. Ejemplo de conversación

```text
Tú:      Busca builders que hayan ganado un hackatón de Stellar en Perú y compruébalos.

Agente:  → search_builders { kind: "winner" }
         → validate_builder { query: "@valeria" }      7 huellas · 2 victorias
         → verify_builder   { query: "@valeria" }      7 de 7 huellas coinciden con Stellar ✔

         Valeria Q. ganó en Stellar Codember Perú, firmado por un organizador aprobado.
         Sus 7 huellas coinciden con la red Stellar.
```

## 8. Despliegue del servicio MCP

Los conectores descubren el inicio de sesión a partir de la dirección MCP. Hay dos formas de exponerlo:

1. **Dominio propio** (por ejemplo `mcp.ejemplo.com`). Ojo: el certificado gratuito de Cloudflare no cubre nombres de dos niveles como `mcp.app.ejemplo.com`.
2. **Compartir el dominio de la app**: enruta la ruta `/mcp` del dominio de la app al servicio `mcp` (puerto 4174, sin quitar el prefijo) y define `GENOMAP_MCP_PUBLIC_URL=https://app.ejemplo.com/mcp`. En este caso la propia app sirve `/.well-known/oauth-protected-resource`.

| Variable | Valor |
| --- | --- |
| `GENOMAP_MCP_PUBLIC_URL` | Dirección MCP completa, p. ej. `https://mcp.ejemplo.com/mcp`. Se define en `app` (se muestra en *Cuenta*) y en `mcp` |
| `GENOMAP_PUBLIC_ORIGIN` | Origen de la app; el servicio `mcp` dirige a los conectores aquí para iniciar sesión |
| `GENOMAP_URL` | La app, vista desde el servicio `mcp`. Por defecto `http://127.0.0.1:4173` (`http://app:4173` en Compose) |
| `GENOMAP_MCP_HOST` / `GENOMAP_MCP_PORT` | Dirección y puerto de escucha (por defecto `127.0.0.1` y `4174`; `0.0.0.0` en contenedor) |

Más detalles de operación en [Despliegue](DESPLIEGUE.md) y del modelo de amenazas en [Seguridad](SEGURIDAD.md).

---

⬅️ [Roles y flujos](ROLES-Y-FLUJOS.md) · [README](../README.md) · ➡️ [Contrato](CONTRATO.md)
