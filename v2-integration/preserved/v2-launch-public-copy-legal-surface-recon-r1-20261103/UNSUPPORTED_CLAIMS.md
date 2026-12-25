# REGISTRO DE CLAIMS Y PROMESAS NO SOPORTADAS EN V2.0 MVP

Este documento consolida el catálogo de afirmaciones, promesas comerciales, referencias a funciones V2.1 y descripciones desalineadas detectadas durante la auditoría read-only en `v2-integration/approved`.

Todas las correcciones correspondientes han sido empaquetadas exclusivamente en `PUBLIC_COPY_CANDIDATE.diff` (sin modificar el código fuente del árbol canónico).

---

## 1. Clasificación por Naturaleza del Claim

```text
┌────────────────────────────────────────────────────────────────────────┐
│ TOTAL CLAIMS DESALINEADOS IDENTIFICADOS: 15                            │
├────────────────────────────────────────────────────────────────────────┤
│ • Promesas de Chat Privado (V2.1 / OFF):                   6           │
│ • Promesas de Revelado Social / Reveal (V2.1 / OFF):       2           │
│ • Promesas de OPIN en superficies SEO (V2.1 / POST-LAUNCH): 5           │
│ • Promesas de Múltiples Salas Temáticas (vs Principal):    3           │
│ • Referencias a Funciones Premium (V2.1 / OFF):            1           │
│ • Afirmaciones Absolutas de Seguridad / Invulnerabilidad:  0 (CERO)   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Inventario Detallado de Hallazgos

### 2.1 Landing Principal y Metadatos SEO
1. **`src/routes/index.tsx` (Línea 84)**:
   - *Claim*: `"Salas en vivo, chat privado y personas reales."`
   - *Motivo de Incompatibilidad*: «chat privado» es una capacidad diferida a V2.1 (`privateChat.*` apagado). «Salas en vivo» (plural) excede la sala única canónica (`Principal`) certificada.
   - *Solución Propuesta*: `"Conversación en vivo y personas reales."`
2. **`src/routes/index.tsx` (Línea 26)**:
   - *Claim*: `"Tu foto se ve desenfocada. Tú decides a quién mostrarla."`
   - *Motivo de Incompatibilidad*: Promete el flujo de autorizaciones dinámicas de revelado (`reveal.*`), que está fuera del MVP V2.0.
   - *Solución Propuesta*: `"Tu foto se ve desenfocada. Tu imagen original es privada."`
3. **`src/routes/index.tsx` (Línea 19)**:
   - *Claim*: Shortcut: `"Salas en vivo"`
   - *Motivo de Incompatibilidad*: Sugiere pluralidad de salas simultáneas.
   - *Solución Propuesta*: `"Sala principal"`
4. **`src/v2/public-routes.json` (Línea 8 - Ruta `/`)**:
   - *Claim*: `"description": "Chactivo: salas en vivo, chat privado y personas reales. Sólo para mayores de 18 años."`
   - *Motivo de Incompatibilidad*: Meta-description desalineada para indexación y snippets.
   - *Solución Propuesta*: `"Chactivo: conversación en vivo y personas reales. Sólo para mayores de 18 años."`

### 2.2 Metadatos de Autenticación
5. **`src/routes/entrar.tsx` (Línea 6)**:
   - *Claim*: `"Entra en Chactivo para acceder a las salas, al chat privado y a las personas."`
   - *Motivo de Incompatibilidad*: Promete acceso a chat privado y plural de salas tras iniciar sesión.
   - *Solución Propuesta*: `"Entra en Chactivo para acceder a la conversación en vivo y a las personas."`

### 2.3 Contenido Preservado de Páginas SEO (`src/v2/preserved-content.ts`)
6. **Línea 41 (Pasos Regionales)**:
   - *Claim*: `"Puedes ir al chat para conversar o revisar OPIN para leer publicaciones de la comunidad."`
   - *Motivo de Incompatibilidad*: Promueve la sección OPIN como alternativa activa de navegación.
7. **Línea 76 (Ruta `/global`)**:
   - *Claim*: `"Chactivo concentra chat, publicaciones y continuidad privada sin obligarte a completar un perfil largo antes de entrar."`
   - *Motivo de Incompatibilidad*: Promete «publicaciones» (OPIN) y «continuidad privada» (chat privado).
8. **Línea 85 (Enlaces de `/global`)**:
   - *Claim*: `{ href: '/opin', label: 'OPIN', description: 'Lee publicaciones e intenciones de la comunidad.' }`
   - *Motivo de Incompatibilidad*: Enlace visible hacia superficie OPIN en página pública indexada.
9. **Línea 129 y 170 (Ruta `/santiago`)**:
   - *Claim*: `"decide con calma si pasas a privado"` y `"Si conectas con alguien, usa el privado..."`
   - *Motivo de Incompatibilidad*: Promueve el paso al chat privado no disponible en V2.0.
10. **Líneas 175 y 189 (Ruta `/santiago`)**:
    - *Claim*: `"Puedes revisar OPIN, volver más tarde o iniciar una conversación..."`
    - *Motivo de Incompatibilidad*: Promete OPIN como fallback ante salas tranquilas.
11. **Líneas 240 y 267 (Ruta `/mas-30`)**:
    - *Claim*: `"Chat, OPIN y ayuda siempre a un enlace..."`, `"Puedes continuar hacia OPIN o la FAQ."`
    - *Motivo de Incompatibilidad*: Referencias a OPIN como ruta de navegación pública.
12. **Líneas 293, 301, 413, 448 (Páginas Internacionales `/ar`, `/br`, `/mx`, `/es`)**:
    - *Claim*: Menciones recurrentes a OPIN en español y portugués.
13. **Línea 480 (Ruta `/faq`)**:
    - *Claim*: `"Las funciones Premium, si están habilitadas, son opcionales y deben revisarse en la pantalla correspondiente."`
    - *Motivo de Incompatibilidad*: Alude a una capa "Premium" inexistente en el modelo de lanzamiento V2.0.
14. **Línea 488 (Ruta `/faq`)**:
    - *Claim*: `"No compartas ubicación exacta... en salas públicas."` (plural).

### 2.4 Asistente KB (`src/proposals/assistantKb.ts`)
15. **Temas `que_es`, `chat`, `privacidad`, `opin` y `personas`**:
    - *Diagnóstico*: La KB estática contiene respuestas aprobadas en R3 que explican la mecánica de solicitudes de chat, solicitudes de revelado de foto y el tablón OPIN. Dado que el puerto del asistente opera cerrado en producción (`BACKEND_NOT_READY`), no genera fugas en vivo, pero debe ser formalmente reconciliada en el momento en que se decida reabrir el asistente.

---

## 3. Ausencia de Afirmaciones Absolutas de Seguridad

Se verificó expresamente que:
- **NO existen** afirmaciones como: `"100% seguro"`, `"nadie puede capturar tu pantalla"`, `"imposible guardar tu foto"`, ni `"anonimato garantizado"`.
- Los textos de `/incorporacion/foto` y `/legal/seguridad` manejan un tono estrictamente factual y sobrio sobre la privacidad técnica del archivo original.
