# Documentación de Genomap

Índice de toda la documentación. Todos los documentos están en español y se enlazan entre sí.

⬅️ [Volver al README principal](../README.md)

## Lectura recomendada

```mermaid
flowchart LR
    R["README<br/>qué es y cómo ejecutarlo"] --> W["RECORRIDO<br/>recorrido con capturas"]
    R --> A["ARQUITECTURA<br/>cómo está hecho"]
    A --> F["ROLES Y FLUJOS<br/>qué hace cada rol"]
    A --> M["MCP Y AGENTES"]
    A --> C["CONTRATO<br/>Soroban"]
    A --> S["SEGURIDAD"]
    R --> D["DESPLIEGUE"]
    D --> V["DESARROLLO"]
```

| # | Documento | Contenido |
| --- | --- | --- |
| 1 | [README](../README.md) | Problema, solución, cómo funciona, tecnologías e instrucciones |
| 2 | [RECORRIDO](../RECORRIDO.md) | Recorrido paso a paso con capturas de la aplicación real |
| 3 | [ARQUITECTURA](ARQUITECTURA.md) | Componentes, flujos, modelo de datos, estados, acceso por rol y despliegue (Mermaid) |
| 4 | [ROLES-Y-FLUJOS](ROLES-Y-FLUJOS.md) | Builder, organizador, moderador y reclutador; check-in, formato y perks |
| 5 | [MCP-Y-AGENTES](MCP-Y-AGENTES.md) | Herramientas MCP, conexión, autenticación, límites y protección de endpoints |
| 6 | [CONTRATO](CONTRATO.md) | Contrato Soroban: funciones, datos en cadena, TTL y pruebas |
| 7 | [SEGURIDAD](SEGURIDAD.md) | Modelo de confianza, controles, amenazas y limitaciones |
| 8 | [DESPLIEGUE](DESPLIEGUE.md) | Instalación, variables, Docker Compose, Testnet y solución de problemas |
| 9 | [DESARROLLO](DESARROLLO.md) | Mapa del código, pruebas, convenciones y contribución |
| 10 | [MODELO-DE-NEGOCIO](MODELO-DE-NEGOCIO.md) | Quién paga, fuentes de ingreso, privacidad y hoja de ruta |
| 11 | [VISION](VISION.md) | Visión, contexto del ecosistema Stellar en Perú y evidencia pública del problema |

## Otros recursos

- Notas técnicas del contrato: [`contracts/attendance/README.md`](../contracts/attendance/README.md).
- Sistema de marca y diseño (en inglés): [`design/DESIGN.md`](../design/DESIGN.md), [`design/COMPONENTS.md`](../design/COMPONENTS.md), [`design/IA.md`](../design/IA.md).
- Historial de tareas de producto (en inglés): [`odd/tasks/`](../odd/tasks/).

---

⬅️ [README principal](../README.md) · ➡️ [Arquitectura](ARQUITECTURA.md)
