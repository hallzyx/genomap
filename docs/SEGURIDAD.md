# Seguridad y modelo de confianza

Qué protege Genomap, de quién y con qué controles, y también lo que **no** garantiza.

📍 Navegación: [README](../README.md) · [Arquitectura](ARQUITECTURA.md) · [Roles y flujos](ROLES-Y-FLUJOS.md) · [MCP y agentes](MCP-Y-AGENTES.md) · [Contrato](CONTRATO.md) · **Seguridad** · [Despliegue](DESPLIEGUE.md) · [Desarrollo](DESARROLLO.md) · [Modelo de negocio](MODELO-DE-NEGOCIO.md) · [Visión](VISION.md)

---

## 1. Qué se debe poder confiar

```mermaid
flowchart TB
    subgraph Confianza["Cadena de confianza de una huella"]
        M["Moderador verifica<br/>al organizador<br/>(fuera de la app)"] --> O["Organizador aprobado"]
        O --> H["Firma la huella<br/>en el check-in"]
        H --> P["Plataforma la ancla<br/>en Stellar"]
        P --> V["Cualquiera la verifica<br/>contra la red"]
    end
```

- La confianza **humana** está en la aprobación manual de organizadores.
- La confianza **técnica** está en que el registro anclado no se puede reescribir sin que se note, y en que cualquiera puede releerlo de la red.
- Un ancla demuestra que la plataforma registró la atestación de un organizador aprobado. **No** prueba por sí sola que la persona haya asistido.

## 2. Controles por área

| Área | Control |
| --- | --- |
| **Roles** | El registro nunca concede rol de organizador ni moderador. Los organizadores se aprueban a mano; el botón de aprobar exige confirmar la verificación externa |
| **Identidad** | Correo y contraseña con Better Auth; secreto de firma estable (`GENOMAP_AUTH_SECRET`, ≥ 32 caracteres) |
| **Billetera** | Se vincula una vez y es permanente. La propiedad se demuestra con una firma de mensaje **SEP-53** verificada en el servidor antes de guardar nada. Nunca se pide una frase secreta ni se mueve dinero. Las billeteras móviles firman una transacción de prueba que **no se envía** |
| **Claves de agentes** | Prefijo `gmk_`, se muestran una vez, se guardan solo como hash SHA-256, revocables, una por cuenta |
| **OAuth** | Código + PKCE; redirecciones solo `https` (o `http` en loopback); tokens de acceso de 1 h y de refresco de 30 días; solo hashes en la base |
| **Validador** | Clave de reclutador/moderador **o** cookie firmada `gm_v` (HMAC, 12 h, `HttpOnly`, `SameSite=Strict`, `Secure` en HTTPS) + comprobación de `Host` + `Sec-Fetch-Site` mismo origen. Límites: 40/min por dirección para visitantes, 120/min por cuenta para agentes |
| **MCP** | Solo lectura; las herramientas existen o no según el rol de quien se conecta; el modo stdio exige `GENOMAP_API_KEY` |
| **Origen** | Con `GENOMAP_PUBLIC_ORIGIN` definido, una solicitud con otro `Host` recibe `421` |
| **Entradas** | Cuerpos JSON limitados a 16 KB, validación estricta de textos, fechas, tipos y formatos; identificadores con formato fijo |
| **Duplicados** | Índice único `(evento, persona, tipo)` y compromiso único por huella |
| **Privacidad** | Perfiles privados por defecto; en la cadena solo hay billetera, tipo, evento, fecha, organizador y hash; nada de nombres, correos ni biografías |
| **Secretos** | La semilla emisora (`GENOMAP_STELLAR_ISSUER_SECRET`) vive solo en el proceso del servidor; la firma por alias de la CLI valida que la transacción devuelta no haya sido alterada |
| **Red Stellar** | En Testnet solo se acepta el RPC HTTPS oficial, sin redirecciones; se comprueba la frase de red antes de operar |
| **Pruebas** | Las rutas críticas (roles, check-in, perks, validador, MCP, Stellar) tienen pruebas automáticas (ver [Desarrollo](DESARROLLO.md)) |

## 3. Escenarios de abuso considerados

| Amenaza | Mitigación |
| --- | --- |
| Alguien se hace pasar por organizador | Aprobación manual con verificación externa |
| Falsificar o alterar una huella en la base de datos | El compromiso anclado deja de coincidir al verificar; **prevalece la red** |
| Reasignar una huella a otra billetera | La billetera es permanente y única; el registro on-chain está atado a ella |
| Robo de la clave de un agente | Solo hay hash en la base; rotar o revocar la anula al instante; es de solo lectura |
| Raspado masivo del validador | Cookie firmada, comprobación de origen y límite por dirección (ver limitación abajo) |
| Reutilizar un código OAuth | Un solo uso, expira en 5 minutos y exige PKCE |
| Enlace de redirección malicioso | Lista de esquemas permitidos y rechazo de fragmentos |

## 4. Limitaciones honestas

- **El validador web es público a propósito.** Un visitante anónimo debe poder consultarlo, así que la cookie firmada y el límite por dirección *encarecen* el raspado pero no lo impiden por completo. Cerrarlo del todo implicaría exigir cuenta en la web.
- **Los enlaces compartidos** (`/api/public/:token`) son abiertos por diseño: son la forma de compartir un perfil.
- **Tras un proxy**, el límite de inicio de sesión (100 solicitudes/min) se comparte entre visitantes porque la app ve la dirección del proxy.
- **Solo Testnet.** No hay soporte de Mainnet; no uses credenciales de prueba ni llaves de publicador en otros entornos.
- **Sin recuperación de cuenta** y el moderador **aún no puede rechazar** solicitudes desde la interfaz.
- **El TTL del contrato** requiere un plan de extensión antes de producción (ver [Contrato](CONTRATO.md#almacenamiento-y-caducidad-ttl)).

## 5. Buenas prácticas de operación

1. Mantén `.env` fuera de Git (ya está en `.gitignore`).
2. Usa un `GENOMAP_AUTH_SECRET` aleatorio, estable y de al menos 32 caracteres.
3. Quita `GENOMAP_MODERATOR_PASSWORD` después del primer inicio de sesión.
4. Nunca reutilices una semilla de Mainnet como emisor de Testnet; rótala si el archivo se filtra.
5. Haz copia de seguridad del volumen `genomap-data` y no lo elimines con `docker compose down -v`.
6. No expongas el puerto HTTP interno a Internet: usa un proxy con HTTPS que conserve el `Host` público.

---

⬅️ [Contrato](CONTRATO.md) · [README](../README.md) · ➡️ [Despliegue](DESPLIEGUE.md)
