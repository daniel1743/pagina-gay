# R34 · recuperación legal y backend

Estado: candidato local, no aplicado remotamente.

## Diagnóstico

La causa raíz no era la interfaz. El contrato existente sólo expone
`onboarding.acceptPolicyAge`, que combina la atestación de 18+ con la política de
comunidad. No existe en el contrato cliente una operación para registrar por
separado Términos y Privacidad, ni una proyección de recibos por documento.

La evidencia histórica del repositorio describe `onboarding_policy_receipts` como
un recibo único por usuario y la migración candidata
`V2_LEGAL_ACCEPTANCE_QA_CANDIDATE_R1.sql` propone `legal_acceptances` como historial
aditivo. Ningún documento legal local está aprobado ni tiene una versión vigente
declarada; por eso no se habilitan aceptaciones reales todavía.

## Cambio local preparado

- Se añadió el tipo `LegalAcceptanceReceipt` y la operación
  `legal.acceptDocument`.
- El adaptador sólo envía el tipo de documento y un `clientMutationId`; la versión,
  usuario y fecha deben venir del servidor.
- La migración local
  `delivery/sql/2026-12-22_legal_receipts_recovery.sql` crea tablas, RLS, RPC,
  idempotencia y rollback manual.
- La migración no declara versiones legales ni registra datos.
- La UI de registro continúa fail-closed mientras no existan documentos aprobados,
  versiones declaradas y un despliegue del contrato.

## Seguridad y rollback

`legal_acceptances` no concede INSERT/UPDATE al cliente. La escritura ocurre sólo
por RPC `SECURITY DEFINER`, derivando el usuario de `auth.uid()`, comprobando la
atestación de edad existente y exigiendo una versión vigente del servidor. El
rollback está al final del SQL y no se ejecutó.

La operación aún requiere un flujo server-side para el caso en que el registro
exija confirmación de correo y no exista sesión autenticada: no se debe guardar un
recibo legal en el navegador ni confiar en metadata editable de Auth.

## Contenido editorial

Los documentos siguen marcados como borradores. Se incorporaron para revisión de
Daniel las cláusulas sobre no entrenamiento con contenido privado, ausencia de
cifrado E2E certificado, enlaces temporales de fotos, límites de filtros
automáticos, actividad real, alias sin anonimato absoluto, drogas, menores,
discriminación, contacto externo, pagos y encuentros presenciales.

La región efectiva de Supabase/Vercel y los plazos de conservación siguen siendo
pendientes de verificación oficial; no se presenta el dato local como fuente
jurídica.

## Verificación

- Auditoría MCP Supabase: bloqueada por `Unknown tool` en esta sesión.
- CLI Supabase: instalado (`2.62.10`), sin sesión autenticada; no se ejecutó SQL.
- Typecheck: PASS.
- Pruebas focalizadas de recibos y rutas/editorial: 22/22 PASS.
- Build Nitro/Vercel: PASS; generó `.vercel/output` y la función SSR.

