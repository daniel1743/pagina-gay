# CHACTIVO V2 — LEGAL BOUNDARY & GOVERNANCE REPORT
## V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1

- **Date**: 2026-11-03
- **Gate**: `V2_LAUNCH_PUBLIC_COPY_FACTUAL_CANONICAL_APPLY_R1`
- **Worktree**: `v2-integration/approved`

---

## 1. Strict Boundary Enforced in this Gate

This gate applied **ONLY factual public copy corrections** that represent verified technical reality in the code. In accordance with strict governance rules:

```text
LEGAL_FINALIZED             = NO
NORMS_APPROVED              = NO
LEGAL_DOCUMENTS_PUBLISHED   = NO
TERMS_VIGENTES_INVENTED     = NO
PRIVACY_VIGENTE_INVENTED    = NO
RECEIPT_BACKEND_MUTATED     = NO
```

---

## 2. Legal Surface Status (`/legal/$slug`)

The canonical routes in `src/routes/legal/$slug.tsx` remain in an honest, transparent pending state:
- **Términos de uso (`/legal/terminos`)**:
  - Title: `Texto en preparación`
  - Body: *"Publicaremos aquí la versión aprobada de este documento, con los datos del responsable y la información de contacto. No mostramos borradores como si fueran el texto en vigor."*
- **Política de privacidad (`/legal/privacidad`)**:
  - Title: `Texto en preparación`
  - Body: *"Publicaremos aquí la versión aprobada de este documento, con los datos del responsable, los plazos de conservación y el canal para ejercer tus derechos. No mostramos borradores como si fueran el texto en vigor."*
- **Normas de la comunidad (`/legal/normas`)**:
  - Title: `La versión definitiva está en preparación`
  - Body: *"Antes de participar tendrás acceso a las normas vigentes y deberás aceptarlas. Mientras no exista esa versión no publicamos un borrador ni damos por aceptado un texto que nadie ha aprobado."*
- **Centro de seguridad (`/legal/seguridad`)**:
  - Title: `Contenido en preparación`
  - Body: *"Publicaremos aquí las medidas de seguridad y moderación de Chactivo. No mostramos textos provisionales."*

---

## 3. Normas de la Comunidad Governance

- The candidate text for Community Norms is currently awaiting formal Owner sanction.
- In `src/routes/incorporacion/index.tsx`, `NORMS_RECORDABLE` remains `false`.
- The UI explicitly informs the user that Norms acceptance is pending server receipt capability and does not fake a local client-side bypass.
- In `src/components/v2/ChatRoomInfo.tsx`, the room header banner states: *"Normas de la comunidad · versión definitiva en preparación"*.
- No legal draft has been promoted to definitive status.

---

## 4. Pending Owner Legal Decisions (OD-L1 to OD-L5)

Formal legal publication remains gated on the 5 Owner Decisions prepared in `v2-integration/preserved/v2-launch-owner-legal-decision-packet-r1-20261103/`:
- **OD-L1**: Terms of Use publication.
- **OD-L2**: Privacy Policy publication & data retention schedule.
- **OD-L3**: Community Norms sanction and fixation of `<<NORMS_VERSION>>`.
- **OD-L4**: Identity of legal entity, jurisdiction, and legal email channel.
- **OD-L5**: Pre-login support channel (S-01).
