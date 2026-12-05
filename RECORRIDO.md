# Recorrido de Genomap con capturas

> **Tu camino es tu prueba.** Un recorrido paso a paso por la aplicación real, de la portada a la verificación en Stellar.

📍 Navegación: [README](README.md) · [Arquitectura](docs/ARQUITECTURA.md) · [Roles y flujos](docs/ROLES-Y-FLUJOS.md) · [MCP y agentes](docs/MCP-Y-AGENTES.md) · [Contrato](docs/CONTRATO.md) · [Seguridad](docs/SEGURIDAD.md) · [Despliegue](docs/DESPLIEGUE.md) · [Desarrollo](docs/DESARROLLO.md) · **Recorrido con capturas**

Todas las capturas salen de la aplicación real (no son maquetas). Se tomaron con un navegador automatizado en español, a 1280×800 en escritorio y 390×844 en móvil, contra un servidor conectado a **Stellar Testnet**. Las huellas de este recorrido se escribieron de verdad en el [contrato de Genomap en Testnet](https://stellar.expert/explorer/testnet/contract/CBELLGK73SCFWDK7CRASWOHHCUPB23AYTHQHDLJ3K3W5MONI3Y5KQUV6), y las pantallas de **Comprobar en Stellar** las vuelven a leer desde la red.

**Las personas, los correos (`@example.test`), las organizaciones y los eventos son ficticios.**

---

## Índice

1. [Personajes y roles](#1-personajes-y-roles)
2. [La portada: la historia en una página](#2-la-portada-la-historia-en-una-página)
3. [Builder: crear cuenta y vincular la billetera](#3-builder-crear-cuenta-y-vincular-la-billetera)
4. [Organizador: solicitud y aprobación del moderador](#4-organizador-solicitud-y-aprobación-del-moderador)
5. [Organizador: crear un evento con formato](#5-organizador-crear-un-evento-con-formato)
6. [Check-in: el ticket, la firma y el anclaje en Stellar](#6-check-in-el-ticket-la-firma-y-el-anclaje-en-stellar)
7. [Eventos: totales y check-in abierto o cerrado](#7-eventos-totales-y-check-in-abierto-o-cerrado)
8. [Perks: beneficios por constancia](#8-perks-beneficios-por-constancia)
9. [Builder: el rastro y la comprobación en Stellar](#9-builder-el-rastro-y-la-comprobación-en-stellar)
10. [Reclutador: validar sin crear cuenta](#10-reclutador-validar-sin-crear-cuenta)
11. [Agentes de IA y MCP](#11-agentes-de-ia-y-mcp)
12. [Glosario, modo oscuro e inglés](#12-glosario-modo-oscuro-e-inglés)
13. [En el celular](#13-en-el-celular)
14. [Qué es real y qué no](#14-qué-es-real-y-qué-no)
15. [Cómo se tomaron estas capturas](#15-cómo-se-tomaron-estas-capturas)

---

## 1. Personajes y roles

El recorrido sigue la historia de ejemplo de [Roles y flujos](docs/ROLES-Y-FLUJOS.md#10-historia-de-ejemplo).

| Rol | Personaje ficticio | Qué hace | Dónde trabaja en la app |
| --- | --- | --- | --- |
| **Builder** | Valeria Quispe, `@valeria` | Reúne huellas y vincula **una** billetera de Stellar, para siempre | *Inicio · Mi rastro · Mi código · Beneficios · Cuenta* |
| **Organizador** | Diego Huamán, `@diego`, de *Comunidad Stellar Lima* | Crea eventos, hace check-in, firma huellas y ofrece perks | *Check-in · Eventos · Beneficios · Mi rastro · Cuenta* |
| **Moderador** | Cuenta de moderación de la demo | Revisa y aprueba organizadores a mano | *Solicitudes · Beneficios · Cuenta* |
| **Reclutador o agente** | Cualquier visitante, o su agente de IA | Valida un rastro en el navegador o por MCP | *Validar · Para reclutadores* |

Eventos de la demo: **Stellar Codember Perú** (presencial, 4 dic 2026) y **Taller Soroban Online** (online, 20 nov 2026).

---

## 2. La portada: la historia en una página

La portada cuenta el producto como una historia. El idioma se elige solo según el navegador y se puede cambiar con el selector **EN / ES**.

![Portada de Genomap con el titular "Tu camino es tu prueba" y una hélice naranja y negra que recorre un mapa topográfico con eventos de ejemplo](docs/walkthrough/01-landing-hero.png)

*Figura 1. El héroe: el rastro de un builder se dibuja sobre un mapa y se trenza como una hélice. Cada nodo es un evento (Lima, CDMX, Buenos Aires…).*

![Sección "El problema": tarjetas de una captura del podio, un certificado PDF y un chat que dice "Pregúntale a Diego"](docs/walkthrough/02-landing-problema.png)

*Figura 2. El problema: hoy los logros viven en capturas, PDFs y la palabra de alguien; nada de eso se puede comprobar.*

![Sección "La solución": una huella de ejemplo firmada y anclada en Stellar, con una tabla de antes y después](docs/walkthrough/03-landing-solucion.png)

*Figura 3. La solución: una huella por evento, firmada por un organizador real, escrita en Stellar y tuya de por vida.*

![Sección "Cómo funciona" con cuatro pasos: muestra tu QR, quien organiza la sella, se ancla en Stellar, comparte un enlace](docs/walkthrough/04-landing-como-funciona.png)

*Figura 4. De la puerta a la cadena en cuatro pasos.*

![Línea de tiempo oscura "Un día en Stellar Codember Perú" con Valeria, Diego y Ana](docs/walkthrough/05-landing-historia.png)

*Figura 5. La historia de un día de evento, hora por hora: Valeria muestra su código, Diego firma, la huella se ancla, gana su equipo y Ana la verifica con su agente de IA.*

![Sección "Un rastro. Tres formas de entrar" con pestañas Builder, Organizador y Reclutador](docs/walkthrough/06-landing-roles.png)

*Figura 6. Tres formas de entrar: builder, organizador y reclutador.*

![Seis tarjetas de beneficios: destaca, segundos no correos, difícil de falsificar, tú tienes el control, beneficios por llegar, listo para agentes de IA](docs/walkthrough/07-landing-beneficios.png)

*Figura 7. Por qué importa, en seis ideas.*

![Sección de confianza con los estados de una huella (verificada, en Stellar, anclando, no se ancló) y las protecciones incluidas](docs/walkthrough/08-landing-confianza.png)

*Figura 8. Cada huella dice cuánto puedes confiar en ella. Cada estado tiene su forma y su icono, nunca solo un color.*

![Sección oscura "Valida a una persona o a mil. Desde tu agente de IA" con un chat de ejemplo que llama a validate_builder y verify_builder](docs/walkthrough/09-landing-agentes.png)

*Figura 9. Para reclutadores y agentes de IA: Genomap habla MCP, solo lectura, con una clave personal por cuenta. El chat es un ejemplo ilustrativo.*

![Cierre de la portada: "Tu próximo evento es tu próxima huella" sobre una hélice luminosa, con tres botones](docs/walkthrough/10-landing-cierre.png)

*Figura 10. El cierre invita a empezar un rastro, validar a alguien u organizar eventos.*

---

## 3. Builder: crear cuenta y vincular la billetera

**Paso 1. Crear la cuenta.** Gratis para builders, con nombre, correo y contraseña.

![Formulario "Cada rastro empieza con un nombre" con nombre Valeria Quispe y correo valeria@example.test](docs/walkthrough/11-registro.png)

*Figura 11. Registro. Un registro nunca otorga permisos de organizador ni de moderador.*

**Paso 2. Elegir el @usuario.** Se elige una vez. La vista previa muestra el enlace público que tendrá el builder.

![Paso 1 de 3 "Prepara tu rastro": campo de usuario con @valeria y la vista previa del enlace /v/valeria](docs/walkthrough/12-usuario.png)

*Figura 12. El @usuario es lo que usan organizadores y reclutadores para encontrar a alguien.*

**Paso 3. La ceremonia de la billetera.** La billetera se convierte en el ancla del rastro **para siempre**: no se puede cambiar ni quitar. Por eso la pantalla va despacio a propósito. Con la extensión Freighter es un clic más una firma gratuita que no mueve dinero; Genomap nunca pide frases secretas.

![Paso 2 de 3: "Esta wallet será tu ancla. Para siempre." con el botón Conectar Freighter y la opción Usar otra wallet](docs/walkthrough/13-billetera-ceremonia.png)

*Figura 13. La ceremonia. Con Freighter, después de conectar hay que marcar dos confirmaciones y **mantener pulsado** el botón para firmar.*

**Ruta manual (otra billetera).** Se pega la dirección (empieza con `G`), Genomap muestra un mensaje para firmar con el estándar SEP-53, y se pega la firma. El servidor verifica la firma antes de guardar nada. Este recorrido usa esta ruta porque el navegador automatizado no tiene extensiones.

![Ruta manual: dirección de la wallet, el mensaje "Link this Stellar wallet to my Genomap profile. This cannot be undone." y una firma en base64](docs/walkthrough/14-billetera-firma-manual.png)

*Figura 14. Firma manual. El mensaje incluye la billetera, la cuenta y un número de un solo uso. (Esta captura usa una segunda cuenta de prueba, por eso la dirección no es la de Valeria.)*

**Paso 4. Listo.** El rastro está vacío hasta el primer evento.

![Mi rastro vacío: "Aún no hay nada aquí" con el botón Ver mi código de check-in, y el fondo con la hélice y la regla lateral](docs/walkthrough/15-builder-rastro-vacio.png)

*Figura 15. El rastro vacío. Al fondo del panel se ven la hélice y la regla de medición, el fondo de todas las pantallas internas.*

**Mi código.** Es lo que el builder muestra en cada evento: un QR que contiene `@valeria`, y el mismo @usuario en texto para que el organizador lo escriba si no puede escanear.

![Ticket "Tu código de check-in" con el QR y el texto @valeria](docs/walkthrough/16-builder-mi-codigo.png)

*Figura 16. Mi código. Es el mismo QR en todos los eventos.*

**Cuenta.** Perfil público, billetera ancla, conexión con agentes de IA y la solicitud para ser organizador.

![Página Tu cuenta con filas para perfil público, wallet ancla, conectar un agente de IA y ser organizador](docs/walkthrough/17-builder-cuenta.png)

*Figura 17. Cuenta.*

---

## 4. Organizador: solicitud y aprobación del moderador

Diego ya tiene su cuenta y su @usuario. Para firmar huellas pide ser organizador desde *Cuenta → Ser organizador*. Nadie puede aprobarse a sí mismo.

![Formulario "Firma las huellas de tu comunidad" con Comunidad Stellar Lima, un enlace y una nota](docs/walkthrough/18-organizador-solicitud.png)

*Figura 18. La solicitud: organización, enlace opcional y una nota sobre eventos que organizó.*

![Pantalla "Solicitud recibida" con tres pasos: solicitud enviada, la revisa una persona, respuesta por correo](docs/walkthrough/19-organizador-en-revision.png)

*Figura 19. En revisión. La revisión la hace una persona, fuera de la app, y la respuesta llega por correo.*

El moderador ve la cola de solicitudes con un contador.

![Panel del moderador: "1 organizador espera." con la solicitud de Comunidad Stellar Lima](docs/walkthrough/20-moderador-cola.png)

*Figura 20. La cola del moderador.*

![Panel lateral con los datos de la solicitud y la casilla "Verifiqué a este organizador fuera de la app" marcada sobre el botón Aprobar](docs/walkthrough/21-moderador-aprobar.png)

*Figura 21. La aprobación es deliberada: el botón **Aprobar** sigue desactivado hasta marcar que se verificó al organizador fuera de la app.*

![Cola vacía "Todo al día" y el aviso "Comunidad Stellar Lima ya puede firmar huellas"](docs/walkthrough/22-moderador-listo.png)

*Figura 22. Cola al día. Diego ya es organizador.*

---

## 5. Organizador: crear un evento con formato

Con la aprobación, el panel de Diego cambia: aparecen **Check-in**, **Eventos** y **Beneficios**. Sin eventos, la primera pantalla indica qué hacer.

![Check-in sin eventos: "Crea tu primer evento" con el botón Crear un evento](docs/walkthrough/23-organizador-sin-eventos.png)

*Figura 23. Organizador sin eventos.*

Cada evento tiene un **formato**: *Presencial*, *Online* o *Sin definir*. Se ve en listas, en el detalle y en cada huella, y los perks pueden pedirlo.

![Diálogo "Nuevo evento" con nombre Stellar Codember Perú, fecha 04/12/2026 y el selector de formato Presencial, Online, Sin definir](docs/walkthrough/24-organizador-crear-evento.png)

*Figura 24. Crear un evento. Al crearlo, queda abierto en el check-in.*

---

## 6. Check-in: el ticket, la firma y el anclaje en Stellar

El check-in es un **ticket** con un solo trabajo: **1** identificar a la persona (escanear su QR con `Alt + Q`, o escribir su @usuario) y **2** elegir qué hizo. El talón izquierdo muestra a quién se le firma.

![Ticket de check-in de Stellar Codember Perú con @valeria escrito, el tipo Asistió elegido y el talón en naranja](docs/walkthrough/25-checkin-ticket-asistio.png)

*Figura 25. Diego escribe `valeria` y elige **Asistió**: el talón se pinta de naranja.*

![El mismo ticket con el tipo Ganó elegido y el talón en dorado](docs/walkthrough/26-checkin-ticket-gano.png)

*Figura 26. Al elegir **Ganó**, el color del talón cambia con una transición suave (dorado). Staff y Ponente tienen sus propios colores.*

Al pulsar **Firmar huella**, la huella queda firmada al instante y Genomap empieza a escribirla en Stellar. Aquí Diego cambió de evento con **Cambiar evento** y firmó a Valeria como **Ponente** en el taller online.

![Ticket del Taller Soroban Online en morado con el sello FIRMADA y, abajo, la huella de Valeria en estado "Anclando…"](docs/walkthrough/27-checkin-anclando.png)

*Figura 27. Anclando: la huella ya está firmada y espera la confirmación de la red.*

![La misma pantalla unos segundos después: 1 firmada, 1 en Stellar, con el sello de Stellar en la fila de Valeria](docs/walkthrough/28-checkin-en-cadena.png)

*Figura 28. En cadena: unos segundos después la huella aparece **en Stellar**. El enlace a la transacción en el explorador está en el detalle de cada huella (figura 39).*

---

## 7. Eventos: totales y check-in abierto o cerrado

![Lista "Tus eventos" con Stellar Codember Perú (presencial, 2 huellas) y Taller Soroban Online (online, 1 huella)](docs/walkthrough/29-organizador-eventos.png)

*Figura 29. La lista de eventos con fecha, formato y número de huellas.*

![Detalle de Stellar Codember Perú: estado CHECK-IN ABIERTO, botón Cerrar check-in y los totales 2 firmadas, 2 en Stellar](docs/walkthrough/30-evento-detalle.png)

*Figura 30. El detalle del evento muestra los totales (firmadas, en Stellar y, si las hay, esperando) y el botón **Cerrar check-in**.*

![Ticket con el aviso "Check-in cerrado" y el enlace Reabrir check-in; el botón Firmar huella está desactivado](docs/walkthrough/31-checkin-cerrado.png)

*Figura 31. Con el check-in cerrado no se puede firmar (el servidor responde `409 checkin_closed`). Se reabre con un clic desde el ticket o desde el detalle del evento.*

---

## 8. Perks: beneficios por constancia

Un **perk** (en la app, *Beneficio*) es algo que un organizador ofrece a quienes ya cumplen ciertos requisitos con las huellas que tienen. No cuesta nada al builder y **no escribe nada en la cadena**. El asistente tiene tres pasos: qué es, quién puede desbloquearlo, y cupos.

![Paso 2 "Quién puede desbloquearlo": requisito 1, al menos 2 huellas en eventos presenciales, solo ancladas en Stellar; requisito 2, al menos 1 huella de ponente](docs/walkthrough/32-perk-requisitos.png)

*Figura 32. Los requisitos se escriben como frases (de 1 a 3). Cada uno combina cantidad, tipo, formato y "solo en Stellar".*

![Paso 3 "Cupos y revisión" con 20 cupos y la vista previa de "Mentoría 1:1 con Comunidad Stellar Lima"](docs/walkthrough/33-perk-publicar.png)

*Figura 33. Cupos opcionales y vista previa antes de publicar.*

![Lista "Tus beneficios" con la mentoría y "0 de 20 cupos reclamados"](docs/walkthrough/34-perk-publicado.png)

*Figura 34. El perk publicado. El organizador ve cuántos cupos se reclamaron y por quién.*

Del lado del builder, el inicio destaca el perk en cuanto su rastro cumple los requisitos.

![Inicio de Valeria: "3 huellas en tu rastro" y un aviso destacado de la mentoría desbloqueada](docs/walkthrough/35-builder-inicio-perk.png)

*Figura 35. El inicio del builder muestra el siguiente paso: aquí, un perk desbloqueado.*

![Panel del perk con el estado DESBLOQUEADO, los dos requisitos cumplidos (2/2 y 1/1) y el botón Reclamar beneficio](docs/walkthrough/36-builder-perk-desbloqueado.png)

*Figura 36. Cada requisito muestra su progreso.*

![Panel del perk RECLAMADO con un código de canje, el botón Copiar y "Quedan 19 de 20 cupos"](docs/walkthrough/37-builder-perk-codigo.png)

*Figura 37. Al reclamar, el builder recibe un **código de canje** para mostrárselo al organizador. Un reclamo por persona.*

---

## 9. Builder: el rastro y la comprobación en Stellar

![Mi rastro de Valeria: 3 huellas, 1 victoria, 3 en Stellar, con filtros por tipo y las tres huellas unidas por la hélice](docs/walkthrough/38-builder-rastro.png)

*Figura 38. El rastro con las tres huellas en Stellar. Cada fila muestra el evento, quién firmó, la fecha y el formato; las hebras de la hélice se cruzan en cada huella.*

![Panel "Huella": pase de Stellar Codember Perú, tipo Ganó, formato Presencial, firmada por Comunidad Stellar Lima, sello "Anclado en Stellar" y el botón Ver en Stellar](docs/walkthrough/39-builder-huella-detalle.png)

*Figura 39. El detalle de una huella, con el botón **Ver en Stellar** que abre la transacción en stellar.expert. Por ejemplo, [esta es la transacción de la huella "Ganó"](https://stellar.expert/explorer/testnet/tx/cf29e4f14eaedd30f6a30e235729ea09d08534e9be4f1486d3242e67880252e5) de este recorrido (puede desaparecer cuando Testnet se reinicie).*

**Comprobar en Stellar** compara, huella por huella, lo que muestra Genomap con lo que guarda la red para la billetera del builder. Si algo no coincide, se marca y manda la red.

![Panel "Lo que dice Genomap vs. lo que dice Stellar": Coincide con la red Stellar, 3 de 3 huellas comprobadas, con una tabla de dos columnas](docs/walkthrough/40-builder-comprobar.png)

*Figura 40. La comprobación coincide: 3 de 3 huellas. Abajo aparece el enlace al contrato.*

Los perfiles son **privados por defecto**. Un interruptor en *Cuenta → Perfil público* los hace visibles.

![Página Perfil público con el interruptor activado y el enlace público /v/valeria](docs/walkthrough/41-builder-perfil-publico.png)

*Figura 41. Perfil público activado. Se puede encontrar por @usuario o por billetera.*

---

## 10. Reclutador: validar sin crear cuenta

![Validador "¿A quién quieres validar?" con "valeria" escrito en el buscador](docs/walkthrough/42-validador.png)

*Figura 42. El validador acepta un @usuario o una dirección de billetera (empieza con `G`).*

![Perfil público de Valeria Quispe: 3 huellas, 1 victoria, 3 en Stellar, 1 organizador, su rastro en forma de hélice, el botón Comprobar en Stellar y la lista de huellas](docs/walkthrough/43-perfil-publico.png)

*Figura 43. El perfil público: la billetera vinculada, los números del rastro, quién lo firmó y cada huella.*

![El mismo perfil con la franja "Coincide con la red Stellar, 3 de 3 huellas comprobadas en la red"](docs/walkthrough/44-perfil-verificado.png)

*Figura 44. Un clic vuelve a comprobar todo el rastro contra la red. El reclutador no tiene que creerle a Genomap.*

![Pantalla "Este camino aún no lleva a ningún lado." para la búsqueda camila_ficticia](docs/walkthrough/45-no-encontrado.png)

*Figura 45. Si no hay resultados, el mensaje dice qué probar.*

---

## 11. Agentes de IA y MCP

Genomap ofrece un servidor **MCP** de solo lectura para que un agente de IA (Claude, Claude Code, Codex…) busque y compruebe rastros públicos con las herramientas `search_builders`, `validate_builder` y `verify_builder`. Detalles en [MCP y agentes](docs/MCP-Y-AGENTES.md).

![Página "Para reclutadores y agentes": "Valida a 1 o a 10.000 builders. Desde tu agente de IA.", con el esquema agente → Genomap → Stellar, instrucciones por cliente y tres pasos para empezar](docs/walkthrough/46-agentes-mcp.png)

*Figura 46. La página para reclutadores y agentes, con instrucciones para conectar cada cliente.*

![Cuenta → Conectar un agente de IA: lista de lo que puede hacer el agente y el botón "Soy reclutador: activar"](docs/walkthrough/47-cuenta-agentes.png)

*Figura 47. El acceso para agentes se activa desde la cuenta. Es solo lectura: un agente nunca puede firmar ni cambiar nada.*

---

## 12. Glosario, modo oscuro e inglés

![Glosario "Palabras raras, explicadas en humano." con términos como prueba, huella, rastro, verificado y en Stellar](docs/walkthrough/48-glosario.png)

*Figura 48. Los términos técnicos se explican en lenguaje humano, aquí y como ayudas dentro de la app.*

![Mi rastro de Valeria en tema oscuro, con la hélice luminosa de fondo](docs/walkthrough/49-modo-oscuro-rastro.png)

*Figura 49. Tema oscuro en el panel.*

![Perfil público de Valeria en tema oscuro](docs/walkthrough/50-modo-oscuro-perfil.png)

*Figura 50. Tema oscuro en el perfil público.*

![Portada en inglés: "Your path is your proof."](docs/walkthrough/51-ingles-landing.png)

*Figura 51. La misma portada en inglés, con el selector **EN**.*

---

## 13. En el celular

En pantallas pequeñas la navegación se pliega en un menú y el panel usa una barra de pestañas abajo.

| Portada | Menú | Perfil público | Check-in del organizador |
| --- | --- | --- | --- |
| ![Portada en el celular](docs/walkthrough/52-movil-landing.png) | ![Menú desplegado en el celular con Entrar, Validar, Para reclutadores, Glosario, idioma y tema](docs/walkthrough/53-movil-menu.png) | ![Perfil público de Valeria en el celular](docs/walkthrough/54-movil-perfil.png) | ![Ticket de check-in en el celular con @valeria y la barra de pestañas inferior](docs/walkthrough/55-movil-checkin.png) |

*Figuras 52 a 55. En el check-in móvil el talón del ticket pasa arriba y las pestañas quedan al alcance del pulgar.*

---

## 14. Qué es real y qué no

- **Real.** Todo el flujo anterior corre en la aplicación real. Las huellas se escriben en el contrato Soroban de Genomap en Stellar Testnet ([`CBELLGK7…KQUV6`](https://stellar.expert/explorer/testnet/contract/CBELLGK73SCFWDK7CRASWOHHCUPB23AYTHQHDLJ3K3W5MONI3Y5KQUV6)), firmadas por la cuenta emisora de la plataforma, y se vuelven a leer de la red para comprobarlas.
- **Testnet.** Es una red de práctica que se reinicia de vez en cuando. Nada aquí tiene valor real, y los enlaces a transacciones pueden dejar de funcionar tras un reinicio.
- **Datos ficticios.** Valeria, Diego, Comunidad Stellar Lima y los eventos son inventados. Los correos usan el dominio reservado `example.test`.
- **La billetera es permanente.** Una vez vinculada no se puede cambiar ni quitar. Genomap nunca pide frases secretas ni mueve dinero; la firma de vinculación es gratuita.
- **Sin recuperación de cuenta.** Hoy no hay "olvidé mi contraseña". Si pierdes el acceso, la billetera sigue ligada a esa cuenta.
- **Moderación solo de aprobación.** El moderador aprueba; no hay todavía una pantalla para rechazar o pedir más información. La verificación del organizador se hace fuera de la app.
- **Perks fuera de la cadena.** Los perks y sus códigos de canje viven solo en Genomap; no escriben nada en Stellar.
- **No se muestra en este recorrido.** La firma con la extensión Freighter (se usó la ruta manual), la vinculación con QR desde una billetera móvil vía WalletConnect (requiere configurar un ID de proyecto), el escáner de cámara del check-in (el navegador automatizado no tiene cámara) y la conexión real de un agente de IA al servidor MCP.

## 15. Cómo se tomaron estas capturas

1. `npm run build` y el servidor real (`server/start.js`) en `127.0.0.1`, con `GENOMAP_STELLAR_NETWORK=testnet` y la base dedicada `.pilot-data/genomap-testnet.sqlite` empezando vacía.
2. Una cuenta de moderación de demo creada al arrancar con un correo `@example.test`.
3. Chrome sin interfaz, manejado por el protocolo DevTools, con idioma `es`, a 1280×800 (escritorio) y 390×844 (móvil). La billetera se vinculó por la ruta manual con un par de claves de prueba generado con `@stellar/stellar-sdk` y una firma SEP-53.
4. Las imágenes se optimizaron (PNG, ≤ 300 KB cada una).

Para levantar el proyecto en tu máquina, sigue [Desarrollo](docs/DESARROLLO.md); para publicarlo, [Despliegue](docs/DESPLIEGUE.md).

---

⬅️ [README](README.md) · [Roles y flujos](docs/ROLES-Y-FLUJOS.md) · [Arquitectura](docs/ARQUITECTURA.md) · [MCP y agentes](docs/MCP-Y-AGENTES.md) · [Contrato](docs/CONTRATO.md) · [Seguridad](docs/SEGURIDAD.md) · [Despliegue](docs/DESPLIEGUE.md) · [Desarrollo](docs/DESARROLLO.md)
