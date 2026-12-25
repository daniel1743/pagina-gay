# MATRIZ DE SUPERFICIES LEGALES PÚBLICAS — CHACTIVO V2.0 MVP

- **Rutas Auditadas**: `/legal/terminos`, `/legal/privacidad`, `/legal/normas`, `/legal/seguridad`, `/normas-comunidad`
- **Archivo Fuente**: `src/routes/legal/$slug.tsx` y `src/routes/normas-comunidad.tsx`
- **Regla de Gobernanza**: Ningún borrador legal (`V2_*_DRAFT_R1.md`) debe publicarse como versión aprobada sin la firma explícita del Owner. No se inventan versiones de normas (`<<NORMS_VERSION>>` no aprobada).

---

## 1. Matriz de Superficies Legales

| Campo / Métrica | `/legal/terminos` | `/legal/privacidad` | `/legal/normas` | `/legal/seguridad` |
|---|---|---|---|---|
| **EXISTS** | `YES` | `YES` | `YES` | `YES` |
| **CONTENT_PRESENT** | `PLACEHOLDER_HONESTO` | `PLACEHOLDER_HONESTO` | `PLACEHOLDER_HONESTO` | `PLACEHOLDER_HONESTO` |
| **OWNER_APPROVAL_REQUIRED** | `YES` | `YES` | `YES` | `YES` |
| **VERSION_PRESENT** | `NO (WITHHELD)` | `NO (WITHHELD)` | `NO (WITHHELD)` | `NO (WITHHELD)` |
| **DRAFT_LANGUAGE** | Ninguno publicado. Indica: *"Texto en preparación... No mostramos borradores como si fueran el texto en vigor."* | Ninguno publicado. Indica: *"Texto en preparación... No mostramos borradores como si fueran el texto en vigor."* | Ninguno publicado. Indica: *"La versión definitiva está en preparación... no publicamos un borrador ni damos por aceptado un texto que nadie ha aprobado."* | Ninguno publicado. Indica: *"Contenido en preparación... No mostramos textos provisionales."* |
| **UNSUPPORTED_PRODUCT_CLAIMS** | `NONE` (0 claims falsos) | `NONE` (0 claims falsos) | `NONE` (0 claims falsos) | `NONE` (0 claims falsos) |
| **CANAL DE CONTACTO DECLARADO** | Pendiente de definición formal por Owner (OD-L2) | Pendiente de definición formal por Owner (OD-L2) | N/A | N/A |

---

## 2. Auditoría Detallada por Documento

### 2.1 `/legal/terminos` (Términos de Uso)
- **Título**: `"Términos de uso"`
- **Estado Presentado**: `"Texto en preparación"`
- **Cuerpo**: `"Publicaremos aquí la versión aprobada de este documento, con los datos del responsable y la información de contacto. No mostramos borradores como si fueran el texto en vigor."`
- **Evaluación**: Cumple plenamente con la regla de honestidad técnica. No expone los borradores existentes en el repositorio (`V2_TERMS_OF_USE_DRAFT_R1.md`) como vinculantes.

### 2.2 `/legal/privacidad` (Política de Privacidad)
- **Título**: `"Política de privacidad"`
- **Estado Presentado**: `"Texto en preparación"`
- **Cuerpo**: `"Publicaremos aquí la versión aprobada de este documento, con los datos del responsable, los plazos de conservación y el canal para ejercer tus derechos. No mostramos borradores como si fueran el texto en vigor."`
- **Evaluación**: Conforme. Espera formalización de plazos de retención y entidad responsable por parte del Owner.

### 2.3 `/legal/normas` (Normas de la Comunidad)
- **Título**: `"Normas de la comunidad"`
- **Estado Presentado**: `"La versión definitiva está en preparación"`
- **Cuerpo**: `"Antes de participar tendrás acceso a las normas vigentes y deberás aceptarlas. Mientras no exista esa versión no publicamos un borrador ni damos por aceptado un texto que nadie ha aprobado."`
- **Gobernanza de Normas**:
  - `NO APPROVAL / NO VERSION INVENTED = YES`.
  - El borrador forense de V1 (`src/forensics/v1-norms-2026-04-12.ts`) se mantiene congelado y aislado sin renderizarse.
  - La URL legacy `/normas-comunidad` redirige con código HTTP 301 permanente a `/legal/normas`.

### 2.4 `/legal/seguridad` (Centro de Seguridad)
- **Título**: `"Centro de seguridad"`
- **Estado Presentado**: `"Contenido en preparación"`
- **Cuerpo**: `"Publicaremos aquí las medidas de seguridad y moderación de Chactivo. No mostramos textos provisionales."`
- **Evaluación**: Evita falsas declaraciones de invulnerabilidad o anonimato absoluto.

---

## 3. Navegación y Vínculos entre Documentos
- La barra de navegación superior de `/legal/$slug` renderiza botones hacia los cuatro documentos.
- El botón de salida *"Inicio"* enlaza directamente a `/` de forma accesible.
- Ningún enlace conduce a páginas 404 ni a rutas desiertas.
