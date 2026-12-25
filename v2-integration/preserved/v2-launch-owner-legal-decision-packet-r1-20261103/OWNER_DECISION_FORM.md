# FORMULARIO DE DECISIÓN EJECUTIVA DEL OWNER — CHACTIVO V2.0 MVP
## VERSIÓN FACTUAL RECONCILIADA (R1)

Este documento contiene **exclusivamente las 5 decisiones ejecutivas** que el **Owner de Chactivo** debe sancionar para cerrar la gobernanza legal y de soporte antes del Go-Live definitivo en Producción.

---

### OD-L1 — TÉRMINOS DE USO

```text
OD-L1 = Sanción y Modo de Publicación de Términos de Uso en /legal/terminos
DECISION_REQUIRED = Elegir el modo de publicación de los Términos de Uso para el Go-Live.
OPTIONS =
  1. OPTION_A (MINIMAL_TECHNICALLY_SUPPORTED_DRAFT):
     Publicar borrador compacto basado estrictamente en hechos técnicos certificados (§1 a §5 + ley chilena).
     (Advertencia: La suficiencia jurídica no la certifica Anti Gravity, sino el Owner / su asesor legal).
  2. OPTION_B (FULL_LEGAL_COUNSEL_REVIEW):
     Esperar visado letrado formal de cláusulas de responsabilidad (§6 a §9 de V2_TERMS_OF_USE_DRAFT_R1.md).
  3. OPTION_C (MAINTAIN_IN_PREPARATION):
     Conservar el panel honesto "en preparación" durante Preview cerrada y aprobar antes de apertura masiva.
CONSEQUENCE = Desbloquea la publicación del texto contractual en /legal/terminos y define el marco de responsabilidad del titular.
```

---

### OD-L2 — POLÍTICA DE PRIVACIDAD Y RETENCIÓN

```text
OD-L2 = Política de Retención de Imágenes y Mensajes en /legal/privacidad
DECISION_REQUIRED = Definir la política de conservación de fotos originales, mensajes de sala y canal de bajas.
OPTIONS =
  1. POLITICA_RETENCION_MINIMA:
     - Foto original: conservada mientras la cuenta exista; fotos de versiones anteriores ('retired') programadas para purga periódica.
     - Mensajes de sala Principal: instruir a backend desarrollo de corte a 500 mensajes / 7 días (hoy no existe en BD).
     - Bajas: canal manual vía correo de soporte mientras el botón de baja en /perfil figure 'Pendiente'.
  2. POLITICA_RETENCION_HISTORICA:
     - Foto original: conservada mientras la cuenta exista sin purga de versiones anteriores para trazabilidad de seguridad.
     - Mensajes de sala Principal: retención indefinida del historial público en tabla Postgres (comportamiento actual).
     - Bajas: canal manual vía correo de soporte.
  3. MANTENER_EN_PREPARACION:
     - Mantener panel honesto "en preparación" en /legal/privacidad hasta definición letrada completa.
CONSEQUENCE = Fija la política oficial de tratamiento de datos, instruye los desarrollos backend requeridos y define el canal de ejercicio de derechos ARCO.
```

---

### OD-L3 — NORMAS DE LA COMUNIDAD Y SELLO DE VERSIÓN

```text
OD-L3 = Sanción de Normas de Comunidad y Fijación de <<NORMS_VERSION>>
DECISION_REQUIRED = Aprobar la redacción de V2_COMMUNITY_NORMS_DRAFT_R1.md y asignar el número oficial de versión.
OPTIONS =
  1. APROBAR_VERSION_20261103_1:
     Sancionar el borrador R1 asignando formalmente la versión oficial "2026-11-03.1".
  2. SOLICITAR_AJUSTES_COPY:
     Ordenar modificaciones concretas de tono o prohibiciones antes de fijar versión.
  3. MANTENER_BLOQUEADO:
     Conservar NORMS_RECORDABLE = false y normas no vigentes.
CONSEQUENCE = Desbloquea a MORADO para implementar el registro del recibo en Supabase, habilita la casilla del paso 3 de incorporación (NORMS_RECORDABLE = true) y publica las normas oficiales en /legal/normas.
```

---

### OD-L4 — TITULARIDAD Y JURISDICCIÓN DEL SERVICIO

```text
OD-L4 = Identificación Legal del Responsable y Fuero Judicial
DECISION_REQUIRED = Proveer los datos de personería y jurisdicción para insertar en los contratos legales.
OPTIONS =
  1. TITULAR_PERSONA_NATURAL:
     Indicar Nombre Completo, RUT/DNI, País y Domicilio/Casilla.
  2. TITULAR_PERSONA_JURIDICA:
     Indicar Razón Social de la empresa, RUT/Tax ID, Representante Legal y Domicilio.
  3. SEUDONIMO_FASE_BETA:
     Operar bajo marca de desarrollo durante Preview privada, formalizando personería previo a apertura comercial.
CONSEQUENCE = Llena los marcadores vacíos [[OI-01]] en Términos y Privacidad, fija la competencia judicial (ej. Santiago de Chile) y habilita la revisión del DPA con Supabase (PROVIDER_SUBPROCESSOR_REVIEW_REQUIRED).
```

---

### OD-L5 — CANAL DE SOPORTE PRE-LOGIN (S-01)

```text
OD-L5 = Canal de Ayuda para Usuarios No Autenticados y Bajas Manuales
DECISION_REQUIRED = Definir el canal de contacto externo en Landing y pantallas de login/registro.
OPTIONS =
  1. PUBLIC_SUPPORT_EMAIL (Recomendada técnicamente):
     Publicar un correo oficial verificado (ej. ayuda@chactivo.com) en el footer y pantallas de acceso. Sirve además para solicitudes ARCO / bajas manuales.
  2. LOGIN_HELP_ROUTE:
     Crear una página informativa estática (/ayuda-acceso) con troubleshooting y enlace a correo.
  3. NO_PRELOGIN_SUPPORT:
     Mantener el estado actual (soporte solo accesible tras iniciar sesión).
CONSEQUENCE = Ofrece una vía de escape para problemas de login, confirmación de correo o bajas sin requerir desarrollo de backend nuevo en el MVP.
```

---

## Plantilla para Respuesta del Owner

Para formalizar su decisión, el Owner puede responder indicando:

```text
OD-L1 = [ 1 / 2 / 3 ]
OD-L2 = [ 1 / 2 / 3 ]
OD-L3 = [ 1 (versión: "2026-11-03.1") / 2 / 3 ]
OD-L4 = [ 1 / 2 / 3 ]
  SERVICE_OWNER_NAME:
  LEGAL_ENTITY:
  RUT_OR_TAX_ID:
  COUNTRY: Chile
  LEGAL_EMAIL:
  SUPPORT_EMAIL: ayuda@chactivo.com
  JURISDICTION: Santiago de Chile
OD-L5 = [ 1 / 2 / 3 ]
```
