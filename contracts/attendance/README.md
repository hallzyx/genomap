# Registro de huellas de Genomap (contrato Soroban)

Un registro público y legible de lo que hizo cada builder, escrito contra su billetera Stellar. La cuenta **administradora** (la que despliega el contrato, controlada por el moderador) es la única que puede escribir: aprueba organizadores y registra lo que cada uno firmó. Cualquiera puede leer los registros de una billetera directamente del contrato, sin pasar por Genomap.

📍 Documentación principal: [README del proyecto](../../README.md) · [Guía del contrato](../../docs/CONTRATO.md) · [Arquitectura](../../docs/ARQUITECTURA.md) · [Seguridad](../../docs/SEGURIDAD.md)

**Desplegado en Stellar Testnet:** [`CBELLGK73SCFWDK7CRASWOHHCUPB23AYTHQHDLJ3K3W5MONI3Y5KQUV6`](https://stellar.expert/explorer/testnet/contract/CBELLGK73SCFWDK7CRASWOHHCUPB23AYTHQHDLJ3K3W5MONI3Y5KQUV6)

## Datos en la cadena

Billetera, tipo de registro (`Attendance`, `Winner`, `Staff`, `Speaker`), identificador y título del evento, fecha del evento (`YYYYMMDD`), identificador del organizador, un hash del registro completo fuera de la cadena (`commitment`) y el momento del ledger en que se ancló. Nombres, correos y biografías **permanecen fuera de la cadena**. Un registro muestra que el administrador configurado lo ancló a nombre de un organizador aprobado; no prueba por sí solo que una persona haya asistido.

## Funciones

| Función | Resultado |
| --- | --- |
| Constructor `(admin: Address)` | Fija al administrador de forma atómica al desplegar |
| `set_organizer(organizer_id, name, approved)` | Solo administrador. Aprueba o revoca a un organizador. Revocar no borra registros pasados |
| `organizer_name(organizer_id)` | Público. Nombre del organizador si está aprobado |
| `issue(wallet, organizer_id, kind, event_id, event, event_date, commitment)` | Solo administrador, para organizadores aprobados. Devuelve `true` al insertar y `false` si la billetera ya tiene ese tipo de registro para ese evento. Rechaza organizador no aprobado, textos vacíos o demasiado largos y fechas inválidas |
| `record_count(wallet)` | Público. Cuántos registros tiene la billetera |
| `records_of(wallet, start, limit)` | Público. Una página de registros, del más antiguo al más reciente. `limit` tiene tope de 50 |

## Caducidad (TTL)

Las entradas usan almacenamiento persistente y su TTL se extiende en cada escritura (a unos 180 días, renovado cuando quedan menos de 30). Los registros que nunca se vuelvan a tocar pueden caducar: antes de producción hay que planear y financiar la extensión y restauración del TTL del código del contrato, de la instancia y de las entradas persistentes. Una consulta no disponible o archivada no debe reportarse como ausencia confirmada sin manejar la restauración. Ver la [guía de archivado de estado de Stellar](https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage/state-archival).

## Compilar y verificar en local

Ejecuta esto desde este directorio, con `wasm32v1-none` instalado:

```sh
cargo fmt --check
cargo test --locked
cargo build --locked --target wasm32v1-none --release
stellar contract info interface --wasm target/wasm32v1-none/release/genomap_attendance.wasm
cargo test --locked compiled_registry_executes_in_soroban_host -- --ignored
```

`GENOMAP_ATTENDANCE_WASM` cambia la ruta del artefacto para la prueba del Wasm compilado. Esa prueba ejecuta el artefacto en el *host* de pruebas de Soroban, no en una red RPC.

---

⬅️ [Volver al README del proyecto](../../README.md) · [Guía del contrato](../../docs/CONTRATO.md)
