# Roles y flujos de usuario

Quién usa Genomap, qué puede hacer cada rol y cómo se recorre cada flujo de principio a fin.

📍 Navegación: [README](../README.md) · [Arquitectura](ARQUITECTURA.md) · **Roles y flujos** · [MCP y agentes](MCP-Y-AGENTES.md) · [Contrato](CONTRATO.md) · [Seguridad](SEGURIDAD.md) · [Despliegue](DESPLIEGUE.md) · [Desarrollo](DESARROLLO.md) · [Recorrido con capturas](../RECORRIDO.md) · [Modelo de negocio](MODELO-DE-NEGOCIO.md) · [Visión](VISION.md)

---

## Índice

1. [Los cuatro roles](#1-los-cuatro-roles)
2. [Builder: del registro a un rastro verificable](#2-builder-del-registro-a-un-rastro-verificable)
3. [Organizador: de la solicitud a la huella firmada](#3-organizador-de-la-solicitud-a-la-huella-firmada)
4. [Check-in con QR o @usuario](#4-check-in-con-qr-o-usuario)
5. [Formato del evento y apertura del check-in](#5-formato-del-evento-y-apertura-del-check-in)
6. [Perks: recompensas por constancia](#6-perks-recompensas-por-constancia)
7. [Moderador: aprobación manual de organizadores](#7-moderador-aprobación-manual-de-organizadores)
8. [Reclutador: validar sin confiar en Genomap](#8-reclutador-validar-sin-confiar-en-genomap)
9. [Tipos de huella](#9-tipos-de-huella)
10. [Historia de ejemplo](#10-historia-de-ejemplo)

---

## 1. Los cuatro roles

| Rol | Cómo se obtiene | Qué hace | Dónde trabaja |
| --- | --- | --- | --- |
| **Builder** | Se registra gratis | Reúne huellas, vincula **una** billetera, comparte su rastro | *Inicio · Mi rastro · Perks · Mi código · Cuenta* |
| **Organizador** | Lo solicita y un moderador lo aprueba a mano | Crea eventos, hace check-in, firma y ancla huellas, ofrece perks | *Check-in · Eventos · Perks · Mi rastro · Cuenta* |
| **Moderador** | Se crea por consola o variables de entorno | Revisa y aprueba organizadores; gestiona todos los perks | *Solicitudes · Perks* |
| **Reclutador / agente** | Cuenta marcada como reclutador, o el validador público | Valida rastros en el navegador o a través de su agente de IA (MCP) | *Validar · Cuenta (conectar agente)* |

> Un registro **nunca** otorga permisos de organizador ni de moderador.

## 2. Builder: del registro a un rastro verificable

```mermaid
flowchart LR
    A["1. Crear cuenta<br/>(correo y contraseña)"] --> B["2. Elegir @usuario<br/>(una sola vez)"]
    B --> C["3. Vincular billetera<br/>(permanente, firma SEP-53)"]
    C --> D["4. Mostrar el QR<br/>en cada evento"]
    D --> E["5. Recibir huellas<br/>firmadas y ancladas"]
    E --> F["6. Activar perfil público<br/>y compartir el enlace"]
```

1. **Cuenta.** Gratis para siempre. Se crea con correo y contraseña.
2. **Nombre de usuario.** Se elige una vez (`a-z`, `0-9` y `_`, de 3 a 24 caracteres, único sin distinguir mayúsculas). Es lo que usan reclutadores y organizadores para encontrarte y hacerte check-in.
3. **Billetera.** Se vincula **una sola vez y no se puede cambiar ni quitar**. Con la extensión **Freighter** es un clic más una firma gratuita que prueba que la billetera es tuya; también se puede pegar una dirección con su firma, o escanear un QR con una billetera móvil compatible con WalletConnect (Freighter Mobile, LOBSTR). Genomap **nunca** pide frases secretas ni mueve dinero.
4. **QR.** Tu QR contiene `@usuario`. Si todavía no elegiste usuario, contiene el código hexadecimal de respaldo.
5. **Rastro.** Cada huella aparece con su estado (anclada, anclando o firmada) y, si está en la cadena, con el enlace a la transacción.
6. **Perfil público.** Es **privado por defecto**. Un interruptor en *Cuenta* lo hace visible en `/v/<usuario>` y `/v/<billetera>`.

El botón **Comprobar en Stellar** compara, huella por huella, lo que muestra Genomap con lo que guarda la red para tu billetera. Si algo no coincide, se marca y gana la red.

## 3. Organizador: de la solicitud a la huella firmada

```mermaid
flowchart LR
    S["Solicita ser organizador<br/>(nombre, enlace, nota)"] --> RV["Moderador revisa<br/>fuera de la app"]
    RV --> AP["Aprobación manual"]
    AP --> EV["Crea un evento<br/>(título, fecha, formato)"]
    EV --> CI["Check-in<br/>(QR o @usuario)"]
    CI --> SG["Elige qué hizo la persona<br/>y firma"]
    SG --> AN["Ancla en Stellar<br/>(un toque)"]
    AN --> PK["Opcional: ofrece perks"]
```

- La solicitud queda *en revisión*; el organizador no puede aprobarse a sí mismo.
- Un organizador aprobado ve **Check-in**, **Eventos** y **Perks**.
- Las huellas repetidas (misma persona, evento y tipo) se rechazan.
- Si la persona aún no vinculó billetera, la huella queda **firmada** y puede anclarse después.

## 4. Check-in con QR o @usuario

La pantalla de check-in es un **ticket** con un único trabajo:

1. Elegir el evento (si el check-in está abierto).
2. **Identificar a la persona** de dos maneras:
   - **Escanear su QR** (se abre la cámara con el atajo `Alt + Q`), o
   - **Escribir su @usuario**.
3. Elegir qué hizo: *Asistió*, *Ganó*, *Staff* o *Ponente*. El color del talón del ticket cambia con una transición suave según el tipo.
4. Pulsar **Firmar huella**.

Si el QR trae un código hexadecimal de 16 caracteres (persona sin usuario), el sistema lo acepta como respaldo.

## 5. Formato del evento y apertura del check-in

- Cada evento tiene un **formato**: *Presencial*, *Online* o *Sin definir*. Se muestra en listados, detalle del evento y en cada huella, para que el builder entienda por qué un perk le pide cierto formato.
- Cada evento tiene el check-in **abierto o cerrado**. Un organizador puede cerrarlo y volver a abrirlo desde el detalle del evento o desde la pantalla de check-in. Con el check-in cerrado, firmar huellas se rechaza con `409 checkin_closed`.

## 6. Perks: recompensas por constancia

Un **perk** es un beneficio que un organizador ofrece a quienes cumplen ciertos requisitos con **las huellas que ya tienen**. No cuesta nada al builder y **no escribe nada en la cadena**.

```mermaid
flowchart TB
    O["Organizador crea un perk<br/>título, descripción, 1–3 requisitos, cupo"] --> L["Lista de perks"]
    L --> B{"¿El rastro del builder<br/>cumple todos los requisitos?"}
    B -- "No" --> P["Muestra el progreso<br/>(p. ej. 1 de 2 requisitos)"]
    B -- "Sí y hay cupo" --> C["El builder reclama<br/>y recibe un código de canje"]
    C --> R["Presenta el código<br/>al organizador"]
```

Cada requisito combina:

| Campo | Valores | Ejemplo |
| --- | --- | --- |
| `count` | 1 a 100 | 3 huellas |
| `kind` (opcional) | `attendance`, `winner`, `staff`, `speaker` | Haber asistido |
| `format` (opcional) | `in_person`, `online` | Presenciales |
| `onChain` (opcional) | `true` | Solo huellas ancladas en Stellar |

Reglas: de 1 a 3 requisitos por perk, cupo opcional (1 a 100 000), un reclamo por persona, los moderadores no reclaman. El organizador ve quién reclamó cada perk y puede archivarlo; un moderador puede archivar cualquiera.

## 7. Moderador: aprobación manual de organizadores

El moderador ve una cola con quién pidió acceso, su correo, enlace y nota. El botón **Aprobar** permanece desactivado hasta que confirma que **verificó al organizador fuera de la aplicación**. Esta fricción es deliberada: la confianza en una huella depende de que el organizador sea quien dice ser.

## 8. Reclutador: validar sin confiar en Genomap

1. Abre `/validate` (o `/v/<usuario>`), escribe un `@usuario` o una dirección que empieza con `G`.
2. Lee el resultado en lenguaje humano ("Ganó 1 hackatón · el mes pasado"), la billetera vinculada y el rastro completo.
3. Pulsa **Comprobar en Stellar**: el servidor relee la cadena y compara. El reclutador no tiene que creerle a Genomap.
4. Si usa un agente de IA, lo conecta por **MCP** (ver [MCP y agentes](MCP-Y-AGENTES.md)) y le pide, por ejemplo, *"busca builders que hayan ganado un hackatón de Stellar en Perú y compruébalos"*.

## 9. Tipos de huella

| Tipo (API) | Nombre en la interfaz | Quién lo recibe |
| --- | --- | --- |
| `attendance` | Asistió | Quien estuvo en el evento |
| `winner` | Ganó | Quien ganó o quedó en el podio |
| `staff` | Staff | Quien ayudó a organizarlo |
| `speaker` | Ponente | Quien dio una charla o taller |

## 10. Historia de ejemplo

> *Personas ficticias.* **Valeria** crea su cuenta, elige `@valeria`, vincula Freighter y activa su perfil público. En **Stellar Codember Perú** muestra su QR; **Diego**, organizador aprobado, lo escanea y firma *Asistió*. Más tarde Valeria gana el hackatón y Diego firma *Ganó*. Con un toque, ambas huellas quedan ancladas en Stellar. **Ana**, reclutadora, le pide a su agente de IA verificar a `@valeria`: el agente llama a `validate_builder` y `verify_builder` por MCP y responde que las huellas coinciden con la red, sin llamar ni escribir a nadie.

---

⬅️ [Arquitectura](ARQUITECTURA.md) · [README](../README.md) · ➡️ [MCP y agentes](MCP-Y-AGENTES.md)
