# Guía de desarrollo

Para quien quiera entender el código, ejecutar las pruebas o contribuir.

📍 Navegación: [README](../README.md) · [Arquitectura](ARQUITECTURA.md) · [Roles y flujos](ROLES-Y-FLUJOS.md) · [MCP y agentes](MCP-Y-AGENTES.md) · [Contrato](CONTRATO.md) · [Seguridad](SEGURIDAD.md) · [Despliegue](DESPLIEGUE.md) · **Desarrollo** · [Modelo de negocio](MODELO-DE-NEGOCIO.md) · [Visión](VISION.md)

---

## 1. Mapa del repositorio

| Ruta | Contenido |
| --- | --- |
| [`server/`](../server/) | API Express, SQLite, autenticación, adaptador de Stellar, acceso de agentes y sus pruebas |
| [`mcp/`](../mcp/) | Servidor MCP (stdio y HTTP) y sus pruebas |
| [`web/src/`](../web/src/) | Aplicación React: `pages/`, `lib/`, `styles/`, componentes compartidos |
| [`contracts/attendance/`](../contracts/attendance/) | Contrato Soroban en Rust |
| [`scripts/verify-testnet.js`](../scripts/verify-testnet.js) | Despliegue y verificación en Testnet |
| [`design/`](../design/) | Sistema de marca y guías de diseño (en inglés) |
| [`odd/tasks/`](../odd/tasks/) | Historial de tareas de producto y diseño (en inglés) |
| [`docs/`](.) | Esta documentación |

### Frontend (`web/src`)

| Archivo / carpeta | Responsabilidad |
| --- | --- |
| `main.jsx` | Punto de entrada, rutas y estilos globales |
| `Shell.jsx`, `ui.jsx`, `kit.jsx`, `marks.jsx` | Estructura, componentes base y representación de huellas |
| `pages/Landing.jsx` | Landing: hero con la hélice y secciones narrativas |
| `pages/Home.jsx` | Panel de cada rol (builder, organizador, moderador, reclutador) |
| `pages/Organizer.jsx` | Check-in con ticket, eventos, QR y apertura/cierre del check-in |
| `pages/Perks.jsx` | Crear, listar y reclamar perks |
| `pages/Validate.jsx` | Validador público y perfil verificable `/v/:consulta` |
| `pages/Account.jsx`, `Ceremony.jsx`, `Agents.jsx` | Cuenta, vinculación de billetera y conexión de agentes |
| `pages/Moderator.jsx` | Cola de aprobación de organizadores |
| `lib/` | `api`, `session`, `i18n`, `copy` (textos EN/ES), `scanner` (jsQR), `freighter`, `walletconnect`, `trail` |
| `styles/` | Tokens de diseño y hojas por área (`tokens`, `components`, `app`, `product`, `flow`, `profile`, `landing`, `backdrop`) |

### Internacionalización

La interfaz elige **español o inglés** según el navegador y ofrece un interruptor visible. Todos los textos visibles viven en [`web/src/lib/copy.js`](../web/src/lib/copy.js) con una entrada por idioma.

## 2. Pruebas

```bash
npm test
```

Ejecuta las pruebas con el *runner* nativo de Node sobre:

| Archivo | Qué cubre |
| --- | --- |
| `server/pilot.test.js` | Flujo principal: cuentas, roles, eventos, formato, check-in abierto/cerrado, check-in por `@usuario`, huellas y anclaje |
| `server/agent.test.js` | Claves, OAuth con PKCE, límites y la puerta del validador |
| `server/perks.test.js` | Reglas de perks, elegibilidad, cupos y reclamos |
| `server/stellar.test.js` | Adaptador de Stellar: firma, red, relectura y verificación |
| `server/config.test.js` | Configuración, validación de `Host`, salud y rutas protegidas |
| `mcp/mcp.test.js` | Herramientas MCP por rol |

Estado actual: **28 pruebas, todas en verde**.

Pruebas del contrato (desde `contracts/attendance`): ver [Contrato](CONTRATO.md#compilar-y-probar-en-local).

## 3. Scripts de npm

| Comando | Qué hace |
| --- | --- |
| `npm start` | Inicia el servidor (carga `.env` si existe) |
| `npm run build` | Compila la SPA con Vite a `dist/` |
| `npm test` | Ejecuta todas las pruebas |
| `npm run bootstrap:moderator` | Crea el primer moderador |
| `npm run verify:testnet -- <alias>` | Despliega y verifica el contrato en Testnet |
| `npm run mcp` | Inicia el servidor MCP (stdio) |

## 4. Convenciones

- **Solo JavaScript** (módulos ES) en servidor y cliente; el contrato es Rust.
- **Migraciones ligeras:** las columnas nuevas se añaden con `addColumn` en [`server/store.js`](../server/store.js), de modo que una base de datos existente se actualiza sola.
- **Errores de API** con forma `{ error: { code, message } }` y códigos estables (`checkin_closed`, `key_required`, `learner_missing`…), que la interfaz traduce desde `copy.js`.
- **Accesibilidad:** el estado nunca se comunica solo con color; foco visible, contraste AA y respeto a `prefers-reduced-motion`.
- **Diseño:** tokens en [`web/src/styles/tokens.css`](../web/src/styles/tokens.css). Guía de marca en [`design/DESIGN.md`](../design/DESIGN.md).
- **Datos de ejemplo:** usa siempre datos ficticios; nunca credenciales ni semillas reales.

## 5. Sistema de diseño

Los documentos de diseño están en [`design/`](../design/) (en inglés): [`DESIGN.md`](../design/DESIGN.md) (marca), [`COMPONENTS.md`](../design/COMPONENTS.md), [`IA.md`](../design/IA.md) (arquitectura de la información), [`PERSONAS.md`](../design/PERSONAS.md), [`AUDIT.md`](../design/AUDIT.md), [`REDESIGN.md`](../design/REDESIGN.md) y [`HANDOFF.md`](../design/HANDOFF.md). La paleta principal usa naranja (`#FF6A2B`), dorado, ciruela y tinta, con un tema claro y otro oscuro.

## 6. Cómo contribuir

1. Haz un *fork* y crea una rama.
2. Ejecuta `npm ci` y `npm test` antes de empezar.
3. Mantén los cambios pequeños y con pruebas cuando toquen rutas del servidor.
4. Añade los textos en **ambos** idiomas en `copy.js`.
5. Abre un *pull request* describiendo el problema y la solución.

---

⬅️ [Despliegue](DESPLIEGUE.md) · [README](../README.md) · ➡️ [Arquitectura](ARQUITECTURA.md)
