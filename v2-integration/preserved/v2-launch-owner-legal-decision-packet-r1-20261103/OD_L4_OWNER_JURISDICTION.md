# OD-L4 — IDENTIFICACIÓN DEL TITULAR, JURISDICCIÓN Y CANALES LEGALES
## RECONCILIACIÓN FACTUAL Y DE GOBERNANZA (R1)

- **Objetivo**: Recabar del Owner los datos de personería, jurisdicción y cadena de proveedores requeridos por la legislación de comercio electrónico y protección de datos para dar validez jurídica a los Términos y a la Política de Privacidad.
- **Regla Estricta**: Antigravity **no infiere** nombres personales, domicilios ni identidades fiscales. Todo dato no aportado documentalmente permanece como `OWNER_INPUT_REQUIRED`.
- **Revisión de Proveedores**: La infraestructura base confirmada en código es **Supabase** (Auth, Postgres, Realtime, Storage). La cadena de subprocesadores de almacenamiento e infraestructura física subyacente (ej. AWS S3, Google Cloud, Cloudflare) queda clasificada como `PROVIDER_SUBPROCESSOR_REVIEW_REQUIRED` y debe ser ratificada con el DPA formal del proveedor.

---

## 1. Formulario de Datos de Titularidad

```text
SERVICE_OWNER_NAME            = OWNER_INPUT_REQUIRED
LEGAL_ENTITY_IF_ANY           = OWNER_INPUT_REQUIRED
COUNTRY                       = OWNER_INPUT_REQUIRED (Referencia habitual del proyecto: Chile)
CONTACT_EMAIL                 = OWNER_INPUT_REQUIRED (ej. contacto@chactivo.com)
LEGAL_CONTACT_CHANNEL         = OWNER_INPUT_REQUIRED (ej. legal@chactivo.com / privacidad@chactivo.com)
JURISDICTION_CHOICE           = OWNER_INPUT_REQUIRED (ej. Tribunales Ordinarios de Santiago de Chile)
BUSINESS_ADDRESS_IF_REQUIRED  = OWNER_INPUT_REQUIRED (Dirección o casilla postal legal)
SUBPROCESSOR_DPA_STATUS       = PROVIDER_SUBPROCESSOR_REVIEW_REQUIRED
```

---

## 2. Justificación Legal de Cada Campo

| Campo | Por qué es Requerido | Consecuencia si se Omite |
|---|---|---|
| **`SERVICE_OWNER_NAME`** | Identifica a la persona natural o representante detrás del servicio. | Los Términos no tendrían validez contractual al carecer de emisor identificado. |
| **`LEGAL_ENTITY_IF_ANY`** | Determina si la responsabilidad patrimonial recae en una sociedad (SpA, Ltda.) o en una persona física. | Si existe sociedad pero no se menciona, la responsabilidad legal recae directamente sobre la persona individual. |
| **`COUNTRY`** | Establece el marco normativo rector de protección al consumidor y tratamiento de datos personales. | Ambigüedad regulatoria internacional. |
| **`CONTACT_EMAIL`** | Canal operativo público para requerimientos generales de usuarios. | Incumplimiento de normativas de transparencia básica de comercio web. |
| **`LEGAL_CONTACT_CHANNEL`** | Buzón exclusivo para recepción de notificaciones judiciales, requerimientos de fiscalía y solicitudes de derechos ARCO. | Si fiscalía o juzgados no tienen canal, pueden solicitar medidas cautelares directas a proveedores de hosting. |
| **`JURISDICTION_CHOICE`** | Fija la sede de los tribunales competentes en caso de controversias. | El usuario podría demandar en su propio domicilio o país de origen. |
| **`BUSINESS_ADDRESS`** | Requerido si se opera bajo una persona jurídica constituida. | Requisito formal de identificación corporativa. |
| **`SUBPROCESSOR_DPA`** | Validación de los términos de subprocesamiento de datos con Supabase. | Exposición ante normativa de transferencia internacional de datos. |

---

## 3. Instrucción para el Owner

El Owner debe completar estos campos en `OWNER_DECISION_FORM.md`.
En caso de operar como persona natural bajo seudónimo de desarrollo durante una fase beta cerrada, debe indicarlo explícitamente para que la asesoría legal adapte la cláusula de titularidad.
