# Contrato Soroban: registro de huellas

Un registro público y legible de lo que hizo cada builder, escrito contra su billetera Stellar. El código está en [`contracts/attendance`](../contracts/attendance/) (Rust) y está **desplegado en Stellar Testnet**.

📍 Navegación: [README](../README.md) · [Arquitectura](ARQUITECTURA.md) · [Roles y flujos](ROLES-Y-FLUJOS.md) · [MCP y agentes](MCP-Y-AGENTES.md) · **Contrato** · [Seguridad](SEGURIDAD.md) · [Despliegue](DESPLIEGUE.md) · [Desarrollo](DESARROLLO.md) · [Modelo de negocio](MODELO-DE-NEGOCIO.md) · [Visión](VISION.md)

---

## Contrato en Testnet

| Dato | Valor |
| --- | --- |
| Red | Stellar Testnet |
| ID del contrato | `CBELLGK73SCFWDK7CRASWOHHCUPB23AYTHQHDLJ3K3W5MONI3Y5KQUV6` |
| Explorador | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CBELLGK73SCFWDK7CRASWOHHCUPB23AYTHQHDLJ3K3W5MONI3Y5KQUV6) |
| Lenguaje | Rust + `soroban-sdk` |
| Fuente | [`contracts/attendance/src/lib.rs`](../contracts/attendance/src/lib.rs) |

> Testnet es una red de práctica que se reinicia cada cierto tiempo. Si se reinicia, hay que redesplegar el contrato y actualizar el ID (ver [Despliegue](DESPLIEGUE.md#verificar-en-stellar-testnet)).

## Quién puede escribir

Solo el **administrador** del contrato: la cuenta que lo despliega, controlada por la plataforma. El administrador:

1. aprueba organizadores (`set_organizer`), y
2. registra lo que cada organizador firmó (`issue`).

**Cualquiera puede leer** los registros de una billetera directamente del contrato, sin pasar por Genomap.

## Qué se guarda en la cadena

| Campo | Descripción |
| --- | --- |
| Billetera | Dirección Stellar de la persona (clave del registro) |
| Tipo | `Attendance`, `Winner`, `Staff` o `Speaker` |
| Evento | Identificador y título |
| Fecha del evento | Formato `YYYYMMDD` |
| Organizador | Identificador del organizador aprobado |
| Compromiso | Hash SHA-256 del registro completo guardado fuera de la cadena |
| Momento del ancla | Tiempo del ledger |

Nombres, correos y biografías **nunca** salen de la base de datos de Genomap. Un registro demuestra que *el administrador configurado lo ancló a nombre de un organizador aprobado*; no prueba por sí solo que la persona haya asistido.

## Funciones

```mermaid
flowchart LR
    ADM(["Administrador"]) -- "constructor(admin)" --> C["Contrato"]
    ADM -- "set_organizer" --> C
    ADM -- "issue" --> C
    ANY(["Cualquiera"]) -- "organizer_name · record_count · records_of" --> C
```

| Función | Resultado |
| --- | --- |
| Constructor `(admin: Address)` | Fija al administrador de forma atómica al desplegar |
| `set_organizer(organizer_id, name, approved)` | Solo administrador. Aprueba o revoca a un organizador. Revocar **no** borra registros pasados |
| `organizer_name(organizer_id)` | Público. Nombre del organizador si está aprobado |
| `issue(wallet, organizer_id, kind, event_id, event, event_date, commitment)` | Solo administrador, para organizadores aprobados. Devuelve `true` al insertar y `false` si la billetera ya tiene ese tipo de registro para ese evento. Rechaza organizador no aprobado, textos vacíos o demasiado largos y fechas inválidas |
| `record_count(wallet)` | Público. Cuántos registros tiene la billetera |
| `records_of(wallet, start, limit)` | Público. Una página de registros, del más antiguo al más reciente. `limit` tiene tope de 50 |

Errores del contrato: `OrganizerNotApproved` (1), `InvalidText` (2), `InvalidDate` (3).

## Almacenamiento y caducidad (TTL)

Las entradas usan almacenamiento **persistente** y su TTL se extiende en cada escritura (a unos 180 días, renovado cuando quedan menos de 30). Los registros que nadie vuelva a tocar **pueden caducar**: antes de producción hay que planear y financiar la extensión y restauración del TTL del código, la instancia y las entradas. Una consulta no disponible o archivada **no debe** reportarse como ausencia confirmada sin manejar la restauración. Guía oficial: [archivado de estado en Stellar](https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage/state-archival).

## Compilar y probar en local

Con Rust, la CLI de Stellar y el objetivo `wasm32v1-none` instalados, desde `contracts/attendance`:

```powershell
cargo fmt --check
cargo test --locked
cargo build --locked --target wasm32v1-none --release
stellar --no-cache contract info interface --wasm target/wasm32v1-none/release/genomap_attendance.wasm
cargo test --locked compiled_registry_executes_in_soroban_host -- --ignored
```

La última prueba ejecuta el Wasm compilado real en el *host* de pruebas de Soroban. Compilar o correr esa prueba **no** despliega nada en un ledger. La variable `GENOMAP_ATTENDANCE_WASM` cambia la ruta del artefacto.

## Cómo lo usa la aplicación

El adaptador [`server/stellar.js`](../server/stellar.js):

1. valida que el RPC corresponda a la red esperada (frase de red de Testnet o standalone);
2. construye la transacción Soroban (`set_organizer` una vez por organizador, luego `issue`);
3. la firma con la cuenta emisora (alias de la CLI en local, o semilla `S…` de Testnet en un servidor limpio, **exactamente una** de las dos);
4. la envía, espera la confirmación y **relee** el registro para comprobarlo;
5. para verificar, llama `records_of` de forma paginada y compara compromisos.

La billetera de la persona no firma nada en el check-in.

---

⬅️ [MCP y agentes](MCP-Y-AGENTES.md) · [README](../README.md) · ➡️ [Seguridad](SEGURIDAD.md) · Notas técnicas originales (en inglés): [`contracts/attendance/README.md`](../contracts/attendance/README.md)
