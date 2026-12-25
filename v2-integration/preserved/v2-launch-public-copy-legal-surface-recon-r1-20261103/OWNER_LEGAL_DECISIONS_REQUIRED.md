# DECISIONES LEGALES REQUERIDAS DEL OWNER — CHACTIVO V2.0 MVP

Para que el lanzamiento de Chactivo V2.0 en producción cumpla con las normativas de protección de datos (ej. Ley 19.628 / GDPR / LGPD) y con la gobernanza de producto, el **Owner** debe emitir las siguientes decisiones y definiciones jurídicas formales:

---

## 1. Paquete de Decisiones Requeridas (OD-L1 a OD-L5)

### OD-L1: Aprobación y Publicación de Términos de Uso
- **Estado Actual**: `/legal/terminos` muestra *"Texto en preparación... No mostramos borradores como si fueran el texto en vigor"*. Existe el borrador de trabajo `V2_TERMS_OF_USE_DRAFT_R1.md` en el repositorio.
- **Acción Requerida del Owner**:
  1. Revisar y firmar el texto definitivo de Términos de Uso.
  2. Asignar versión oficial (ej. `2026-11-03.1`).
  3. Autorizar el reemplazo del panel de espera por el articulado completo en `DOCS['terminos']`.

### OD-L2: Aprobación de Política de Privacidad y Plazos de Retención
- **Estado Actual**: `/legal/privacidad` muestra *"Texto en preparación"*.
- **Acción Requerida del Owner**:
  1. Validar la base legal del tratamiento y la política de retención de imágenes originales en Storage.
  2. Proveer la dirección de correo oficial para el ejercicio de derechos ARCO / privacidad (ej. `privacidad@chactivo.com`).
  3. Sancionar la versión formal de `V2_PRIVACY_POLICY_DRAFT_R1.md`.

### OD-L3: Sanción de Normas de la Comunidad y Sello de Versión
- **Estado Actual**: Bloqueado formalmente (`BLOCKED_OWNER_DECISION`). El paso 3 de incorporación tiene `NORMS_RECORDABLE = false` porque el backend no expone la persistencia del recibo y `<<NORMS_VERSION>>` no ha sido fijada.
- **Acción Requerida del Owner**:
  1. Aprobar la redacción definitiva de las Normas de la Comunidad (reemplazando el borrador forense V1 de 2026-04-12).
  2. Definir el identificador canónico de versión de normas (ej. `2026-11-03.1`).
  3. Ordenar a MORADO/CIAN la implementación del almacenamiento del recibo en backend para que el checkbox en `/incorporacion/` pueda habilitarse.

### OD-L4: Identificación del Titular y Jurisdicción Aplicable
- **Estado Actual**: Los textos legales no indican razón social, RUT/NIF, ni domicilio legal del responsable de la plataforma.
- **Acción Requerida del Owner**:
  1. Proveer la identificación legal del titular del sitio (persona jurídica o natural responsable).
  2. Confirmar la jurisdicción legal y tribunal competente para la resolución de controversias (ej. Tribunales Ordinarios de Santiago de Chile).

### OD-L5: Canal de Soporte Pre-Autenticación (Decisión S-01)
- **Estado Actual**: `/soporte` está disponible en modo informativo únicamente para usuarios con sesión `bootstrap` (incorporación) o `eligible`. Si una persona no puede entrar o crear cuenta, no tiene canal de contacto público.
- **Acción Requerida del Owner**:
  1. Definir si se publicará un correo público de ayuda externa (ej. `ayuda@chactivo.com`) en la Landing o en `/entrar` para atender casos de bloqueo de acceso.

---

## 2. Impacto en el Lanzamiento

- **En Preview / Staging / QA**: La plataforma es plenamente certificable con los paneles actuales de *"Texto en preparación"*, garantizando que ningún texto provisional o no autorizado sea interpretado como vinculante.
- **En Producción Pública Definitiva**: El Owner debe emitir formalmente OD-L1, OD-L2 y OD-L3 antes del corte final (Go-Live definitivo) para que los textos legales en vigor rijan los nuevos registros.
