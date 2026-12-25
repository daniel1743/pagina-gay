# AUDITORÍA DE COPY DE FOTO Y PRIVACIDAD DE IMAGEN — CHACTIVO V2.0 MVP

- **Superficie**: Políticas y Copy de Fotografía de Perfil
- **Archivos Auditados**:
  - `src/routes/incorporacion/foto.tsx`
  - `src/components/v2/PhotoPipeline.tsx`
  - `src/routes/index.tsx`
  - `src/routes/_app/perfil.tsx`

---

## 1. Límites y Autoridad Certificada de Foto

La arquitectura de fotos de Chactivo V2 fue certificada bajo los contratos de Photo QA y almacenamiento seguro. Las únicas afirmaciones técnicamente respaldadas y autorizadas para el MVP son:

1. **Foto Obligatoria**: La subida de una foto real de rostro (o la activación de un avatar temporal de 24 horas) es condición indispensable para completar la incorporación y participar en salas y directorio.
2. **Procesamiento Exclusivo en Servidor**: El navegador nunca genera el desenfoque ni previsualiza una foto como "lista" localmente; la versión desenfocada es producida exclusivamente por el worker de procesamiento en backend.
3. **Privacidad del Original**: La imagen original de alta resolución se almacena en un bucket privado de Supabase Storage. Nunca se entrega a clientes web ni a otros usuarios.
4. **Presentación Pública Desenfocada**: La única representación accesible públicamente o para otros participantes es el derivado desenfocado (`kind: 'blurred'`).
5. **Acceso Restringido**: El acceso a la imagen original está estrictamente limitado a personal administrativo autorizado para fines de moderación, prevención de suplantación o requerimientos de soporte.

---

## 2. Afirmaciones Prohibidas en V2.0 (No Certificadas)

El copy visible **no debe** bajo ninguna circunstancia:
- **Prometer revelado social V2.1**: No afirmar que los usuarios pueden «enviar solicitudes para ver la foto original», «aprobar quién ve su foto» o «revelar mutuamente fotos». El subsistema `reveal.*` está formalmente cerrado (`V2.1 / OFF`).
- **Prometer álbum o fotos adicionales**: La carga de múltiples fotos o galerías secundarias está diferida para V2.1.
- **Garantizar imposibilidad técnica absoluta de capturas de pantalla**: No utilizar términos como *"100% blindado contra capturas"*, *"imposible descargar"* o *"garantía absoluta de anonimato"*, ya que técnicamente ningún cliente web puede impedir capturas externas del sistema operativo o cámaras fotográficas.

---

## 3. Matriz de Auditoría de Copy de Foto

| Archivo | Copy Auditado | Estado | Dictamen |
|---|---|---|---|
| `src/routes/index.tsx` (L. 26) | `"Tu foto se ve desenfocada. Tú decides a quién mostrarla."` | `REWRITE` | Promete revelado social V2.1. Reemplazar por: *"Tu foto se ve desenfocada. Tu imagen original es privada."* |
| `src/routes/incorporacion/foto.tsx` (L. 38-39) | `"Tu foto original es privada. Los demás ven una versión desenfocada. La foto completa no se muestra a otras personas en esta versión."` | `COMPLIANT` | Impecable: declara explícitamente que la foto completa no se muestra a terceros en esta versión. |
| `src/routes/incorporacion/foto.tsx` (L. 46-47) | `"Acceso restringido. Sólo el equipo autorizado puede acceder al original, y únicamente para seguridad, moderación o soporte."` | `COMPLIANT` | Conforme a la realidad técnica y legal. |
| `src/components/v2/PhotoPipeline.tsx` (L. 32) | `"Tu foto está lista. Los demás ya la ven desenfocada."` | `COMPLIANT` | Factual y exacto respecto al estado del pipeline. |
| `src/routes/_app/perfil.tsx` (L. 55-57) | `"Otros la ven desenfocada"` | `COMPLIANT` | Badge informativo sobre la foto principal del perfil propio. |
