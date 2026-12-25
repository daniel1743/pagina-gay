# OD-L1 — DECISIÓN Y DESPIECE DE TÉRMINOS DE USO
## RECONCILIACIÓN FACTUAL Y DE GOBERNANZA (R1)

- **Destino Canónico en Producto**: `/legal/terminos`
- **Estado en Producto Actual (`v2-integration/approved`)**:
  - Panel informativo honesto: *"Texto en preparación... No mostramos borradores como si fueran el texto en vigor."*
  - Ningún texto vinculante publicado.
- **Material Base Existente en Repositorio**:
  - `V2_TERMS_OF_USE_DRAFT_R1.md` (396 líneas, borrador estructurado en 14 secciones).
- **Principio de Gobernanza**: Anti Gravity audita el respaldo técnico de las afirmaciones operativas, pero **NO determina la suficiencia jurídica** de un contrato. La decisión de suficiencia legal corresponde exclusivamente al Owner y a su asesoría jurídica (`LEGAL_SUFFICIENCY = OWNER/COUNSEL_DECISION`).

---

## 1. Qué Existe Técnicamente Respaldado

1. **Requisitos de cuenta respaldados**:
   - Mayoría de edad (18+ obligatorio) capturada en onboarding (§2).
   - *Nota*: Se elimina la afirmación de "control de unicidad de cuenta", ya que no existe deduplicación biométrica ni validación de cédula de identidad en el código.
2. **Uso y visualización de fotos**:
   - Obligación de rostro propio. En el MVP V2.0, el original permanece en servidor (bucket `profile-original`) y la visualización pública se limita al derivado desenfocado (bucket `profile-blurred`) (§3).
3. **Conductas prohibidas**:
   - Acoso, extorsión, transacciones comerciales en sala. Corresponde al texto del candidato de normas (`CURRENT_CANDIDATE_TEXT`) (§4).
4. **Mecanismos de moderación comprobados**:
   - Bloqueo mutuo mediante RPC `safety_block` / `safety_unblock` sobre tabla `public.blocks`.
   - Reporte confidencial mediante RPC `safety_report` sobre tabla `public.reports` (§5).
5. **Marcadores pendientes de titularidad**:
   - `OI-01`: Identificación legal del titular (persona natural o jurídica).
   - `OI-03`: Canal de contacto y notificaciones legales verificado.

---

## 2. Despiece y Clasificación de Secciones del Borrador

| Sección del Borrador | Contenido / Alcance | Clasificación Técnica | Acción / Autoridad Necesaria |
|---|---|---|---|
| **§1. Identificación del prestador** | Razón social o nombre, RUT, domicilio, correo | `OWNER_CAN_DECIDE` | **Bloqueante**: Owner debe aportar datos (OD-L4). |
| **§2. Requisitos de usuario** | Mayoría de edad (18+) y veracidad de datos | `TECHNICAL_FACT` | Respaldado por código de incorporación (edad declarada). |
| **§3. Reglas de la fotografía** | Rostro propio, desenfoque público en V2.0 | `TECHNICAL_FACT` | Respaldado por arquitectura de foto certificada. |
| **§4. Conductas prohibidas** | Acoso, extorsión, cuentas fraudulentas | `CURRENT_CANDIDATE_TEXT` | Alineado con borrador de Normas (`NORMS_VERSION = NOT_APPROVED`). |
| **§5. Medidas de moderación** | Reporte, bloqueo mutuo y suspensión de acceso | `TECHNICAL_FACT` | Respaldado por `public.blocks` y `public.reports`. |
| **§6. Propiedad intelectual** | Licencia de uso y contenidos del usuario | `COUNSEL_REVIEW_RECOMMENDED` | Requiere validación letrada sobre licencias de mensajes públicos. |
| **§7. Exclusión de garantías** | Servicio "tal cual", interrupciones | `COUNSEL_REVIEW_RECOMMENDED` | Requiere revisión jurídica para validez ante juzgados locales. |
| **§8. Limitación de responsabilidad** | Límite frente a daños o conductas de terceros | `COUNSEL_REVIEW_RECOMMENDED` | Crítico: abogados deben validar que no sea cláusula abusiva nula. |
| **§9. Indemnidad** | Obligación de mantener indemne al servicio | `COUNSEL_REVIEW_RECOMMENDED` | Cláusula jurídica que exige lenguaje letrado estándar. |
| **§10. Modificación de términos** | Aviso previo de cambios y aceptación | `COUNSEL_REVIEW_RECOMMENDED` | Debe alinearse con el flujo de consentimiento explícito de V2. |
| **§11. Ley y jurisdicción** | Tribunales y ley aplicable (ej. Chile) | `OWNER_CAN_DECIDE` | Owner define el fuero; abogado valida la cláusula. |

---

## 3. Opciones Estructuradas de Decisión para el Owner

```text
OPTION_A =
MINIMAL_TECHNICALLY_SUPPORTED_DRAFT

LEGAL_SUFFICIENCY =
OWNER/COUNSEL_DECISION
```

- **Opción A (`OPTION_A: MINIMAL_TECHNICALLY_SUPPORTED_DRAFT`)**:
  - Publicar una versión compacta basada estrictamente en los hechos técnicos y operativos comprobados (§1 a §5 + ley chilena y fuero).
  - *Advertencia de suficiencia*: Esta opción reduce las promesas técnicas al mínimo verificable, pero corresponde al Owner y su abogado decidir si es legalmente suficiente para la exposición pública de su negocio.
- **Opción B (`OPTION_B: FULL_LEGAL_COUNSEL_REVIEW`)**:
  - Remitir el borrador integral `V2_TERMS_OF_USE_DRAFT_R1.md` a un abogado externo para el visado formal de las cláusulas de responsabilidad (§6 a §9) antes de publicar en `src/routes/legal/$slug.tsx`.
- **Opción C (`OPTION_C: MAINTAIN_IN_PREPARATION`)**:
  - Conservar el panel honesto *"Texto en preparación"* durante la fase de Preview cerrada y aprobar antes de abrir el tráfico masivo.
