# V2_OWNER_LEGAL_PACKET_FACTUAL_CORRECTION_R1
## Paquete de Preparación de Decisiones Legales del Owner (Reconciliado Factualmente)

- **Fecha**: 2026-11-03
- **Gate**: `V2_OWNER_LEGAL_PACKET_FACTUAL_CORRECTION_R1`
- **Modo**: `READ_ONLY / DECISION_PREPARATION_ONLY`
- **Fuente de verdad de código (`v2-integration/approved`)**: `SOURCE_CHANGED = NO`
- **Veredicto**: `OWNER_LEGAL_DECISION_PACKET_FACTUALLY_RECONCILED`

---

## 1. Propósito de este Paquete Reconciliado

Este paquete concentra y estructura exclusivamente las **5 decisiones ejecutivas** que el **Owner de Chactivo** debe tomar para cerrar la gobernanza legal y de soporte antes del Go-Live definitivo en Producción:

1. **OD-L1**: Aprobación y publicación de Términos de Uso (`/legal/terminos`).
2. **OD-L2**: Aprobación de Política de Privacidad y matriz de retención (`/legal/privacidad`).
3. **OD-L3**: Sanción formal de Normas de la Comunidad y fijación de `<<NORMS_VERSION>>` (`/legal/normas`).
4. **OD-L4**: Identificación del titular del servicio, jurisdicción, canal de contacto legal y DPA.
5. **OD-L5**: Definición del canal de soporte pre-login para usuarios sin acceso (Decisión S-01).

---

## 2. Reconciliación Factual Aplicada en R1

1. **Corrección de buckets**: Se erradica `photos-original`. Los únicos buckets certificados son `profile-original` y `profile-blurred`.
2. **Erradicación de afirmaciones de unicidad**: Se eliminó la afirmación de "control de unicidad de cuenta", clarificando que el MVP no realiza reconocimiento facial ni deduplicación biométrica.
3. **Privacidad del original acotada**: Redacción fiel al producto actual: *"En el MVP V2.0 la imagen original permanece privada y no forma parte de las superficies públicas del producto."* (Reveal permanece V2.1 / OFF).
4. **Objetos de base de datos**: Se diferencian capabilities (`safety.block`, `safety.report`), RPCs (`safety_block`, `safety_unblock`, `safety_report`) y tablas reales (`public.blocks`, `public.reports`).
5. **Retención y borrado honestos**: Se aclara que `retired` no se purga por defecto en Storage, que no hay corte automático a 500 mensajes ni 7 días en `public.messages`, y que la opción de autoservicio de borrado de cuenta en `/perfil` se encuentra en estado `Pendiente`.
6. **Presencia**: Se clasifica como `NOT_CERTIFIED_FOR_LEGAL_FACT` (en interfaz: *"La presencia en salas se activará cuando el servicio esté certificado"*).
7. **Suficiencia legal**: Anti Gravity no califica suficiencia jurídica. `OPTION_A` se presenta como `MINIMAL_TECHNICALLY_SUPPORTED_DRAFT` y `LEGAL_SUFFICIENCY = OWNER/COUNSEL_DECISION`.
8. **Normas**: Se distingue taxativamente entre `CURRENT_CANDIDATE_TEXT`, `OWNER_APPROVED_NORMS` y `TECHNICALLY_ENFORCED_RULE`.
9. **Copy de producto**: Clasificado como `APPROVED_FOR_LATER_APPLY` (listo en `PUBLIC_COPY_PRODUCT_TRUTH_CANDIDATE.diff`; no aplicado todavía a `approved/`).

---

## 3. Invariantes de Gobernanza en este Gate

```text
SOURCE_CHANGED             = NO
SQL_CHANGED                = NO
QA_CHANGED                 = NO
PRODUCTION_CHANGED         = NO
NORMS_APPROVED             = NO
LEGAL_DOCUMENT_PUBLISHED   = NO
DEPLOY                     = NO
PUSH                       = NO
```

Ningún borrador legal ha sido publicado como vigente. La ruta canónica `/legal/$slug` continúa presentando paneles honestos de *"en preparación"*.

---

## 4. Estructura de Documentos del Paquete

| Archivo | Contenido / Función |
|---|---|
| `README.md` | Este documento de control y resumen ejecutivo de la reconciliación factual. |
| `FACTUAL_CLAIMS_LEGAL_MATRIX.md` | Matriz obligatoria de afirmaciones clasificadas punto por punto con taxonomía estricta. |
| `OD_L1_TERMS.md` | Diagnóstico, despiece técnico y clasificación de Términos de Uso (`OPTION_A` vs `OPTION_B`). |
| `OD_L2_PRIVACY.md` | Matriz de tratamiento de datos basada estrictamente en el sustrato real del MVP V2.0. |
| `OD_L3_NORMS.md` | Distinción entre candidate text, owner approved y rules técnicas vigentes. |
| `OD_L4_OWNER_JURISDICTION.md` | Formulario de datos de titularidad, empresa, país, correo legal y DPA. |
| `OD_L5_PRELOGIN_SUPPORT.md` | Análisis comparativo de 4 alternativas para soporte pre-autenticación y bajas manuales. |
| `OWNER_DECISION_FORM.md` | Formulario ejecutivo de 5 preguntas cerradas para decisión directa del Owner. |
| `NONLEGAL_COPY_FIXES_READY.md` | Catálogo de correcciones de producto conceptualmente aprobadas (`APPROVED_FOR_LATER_APPLY`). |
| `PUBLIC_COPY_PRODUCT_TRUTH_CANDIDATE.diff` | Diff candidato de producto puro (sin dependencias legales). |
| `PUBLIC_COPY_LEGAL_PENDING_CANDIDATE.diff` | Diff candidato dependiente de las decisiones legales del Owner. |
| `STATUS.json` | Estado de verificación estructurado en JSON. |
| `SHA256SUMS.txt` | Sumas de verificación criptográfica de todos los archivos del paquete. |
