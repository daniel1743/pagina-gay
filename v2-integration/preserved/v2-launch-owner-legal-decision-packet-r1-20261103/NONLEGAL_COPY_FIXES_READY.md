# CORRECCIONES DE COPY DE PRODUCTO LISTAS (SIN DEPENDENCIA LEGAL)
## CLASIFICACIÓN: APPROVED_FOR_LATER_APPLY

- **Propósito**: Aislar las inconsistencias de copy detectadas en el producto que son estrictamente de naturaleza técnica/funcional (promesas de capacidades V2.1 o plurales de salas) de aquellas que requieren firma o decisión jurídica.
- **Estado de Gobernanza**: `APPROVED_FOR_LATER_APPLY` (Aprobado conceptualmente; listo en candidate diff).
- **Regla Estricta**: `APPLY = NO` (NO se modifican archivos en `v2-integration/approved` todavía).

---

## 1. Por qué Estas Correcciones NO Necesitan Asesoría Legal

A diferencia de los Términos de Uso o la Política de Privacidad, estas correcciones **no implican contratos ni calificaciones jurídicas**:
Son simplemente alineaciones de la interfaz de usuario con la verdad técnica del código certificado en el MVP V2.0. Corregirlas evita la publicidad engañosa sobre funciones que el backend mantiene apagadas.

---

## 2. Catálogo de Correcciones Conceptualmente Aprobadas

### 2.1 Ajuste de Reveal (V2.1 / OFF)
- **Superficie**: Landing (`src/routes/index.tsx`, Línea 26).
- **Texto anterior erróneo**: *"Tu foto se ve desenfocada. Tú decides a quién mostrarla."* (Prometía mecanismo de intercambio social `reveal.*` que está apagado).
- **Texto aprobado**: *"Tu foto se ve desenfocada. Tu imagen original es privada."*

### 2.2 Ajuste de "Salas en vivo" (Plural) a Sala Principal Canónica
- **Superficie**: Landing (`src/routes/index.tsx`, Línea 19).
- **Texto anterior erróneo**: *"Salas en vivo"* (Inducía a creer que había múltiples canales de entrada).
- **Texto aprobado**: *"Sala principal"*

### 2.3 Retiro de Promesa de "Chat Privado" (V2.1 / OFF)
- **Superficies**: Landing (`src/routes/index.tsx`), Meta SEO (`src/v2/public-routes.json`), Head de Login (`src/routes/entrar.tsx`).
- **Texto anterior erróneo**: *"Salas en vivo, chat privado y personas reales"*.
- **Texto aprobado**: *"Conversación en vivo y personas reales"*.

### 2.4 Retiro de Enlaces y Menciones a "OPIN" (V2.1 / POST-LAUNCH)
- **Superficies**: Páginas preservadas (`src/v2/preserved-content.ts` en rutas `/global`, `/santiago`, `/mas-30`, `/faq`).
- **Ajuste aprobado**: Retirar el link activo `{ href: '/opin' }` y enlaces directos hacia OPIN en el MVP V2.0.

### 2.5 Retiro de Afirmaciones de Modalidad "Premium"
- **Superficie**: FAQ (`src/v2/preserved-content.ts`, Línea 480).
- **Texto anterior erróneo**: *"Las funciones Premium, si están habilitadas..."*.
- **Texto aprobado**: *"El chat público está disponible sin costo. El registro y la participación en la sala principal son gratuitos."*

---

## 3. Estado del Diff Candidato

El diff candidato correspondiente a estas correcciones se conserva intacto en:
`v2-integration/preserved/v2-launch-owner-legal-decision-packet-r1-20261103/PUBLIC_COPY_PRODUCT_TRUTH_CANDIDATE.diff`

No se aplicará al código fuente hasta que el ciclo de decisiones y certificación de gobernanza lo ordene explícitamente.
