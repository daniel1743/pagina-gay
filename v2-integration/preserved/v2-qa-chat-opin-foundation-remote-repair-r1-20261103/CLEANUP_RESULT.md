# CLEANUP_RESULT — PASS

## Resultado entregado por el Owner

```text
FIXTURE_CLEANUP_RESULT  = PASS
FIXTURE_ROWS_REMAINING  = 0
FIXTURE_RECEIPTS_REMAINING = 0
```

## Semántica del cleanup (artefacto certificado)

La etapa de limpieza:

- Solo se ejecuta si PROOFS dieron `19/0` y VERIFIER_FINAL dio `38/0`.
- Borra **únicamente** filas creadas por `FIXTURES.sql`, identificadas por:
  - `import_batch like 'fixtures-r1%'`;
  - los UUID fijos `11111111-1111-4111-8111-111111111111` y
    `22222222-2222-4222-8222-222222222222`.
- Borra los recibos de `onboarding_policy_receipts` **antes** que los usuarios
  de `auth.users`, sin depender del cascade.
- No borra datos ajenos, no hace limpieza general de QA.

Alcance contractual de la limpieza: 20 mensajes, 10 posts, 2 comentarios,
32 filas de ledger, 1 recibo de onboarding, 2 usuarios de `auth.users` y sus
filas dependientes.

## Corroboración read-only independiente (2026-11-03)

| Tabla | Filtro | Resultado |
|---|---|---|
| `messages` | `import_batch = fixtures-r1-messages` | 0 |
| `opin_posts` | `import_batch = fixtures-r1-opin` | 0 |
| `opin_comments` | `import_batch = fixtures-r1-comments` | 0 |
| `import_ledger` | `import_batch like fixtures-r1%` | 0 |
| `onboarding_policy_receipts` | `user_id in (U1, U2)` | `[]` |

## Conclusión

```text
CLEANUP = PASS
FIXTURES_REMAINING = 0
FIXTURE_RECEIPTS_REMAINING = 0
```

Los conteos exactos de borrado por tabla no forman parte de la salida entregada
por el Owner; la certificación local los registra como
`comments=2 posts=10 messages=20 ledger=32 receipts=1 auth_users=2`
(`evidence/29`), pero no se atribuyen a la ejecución remota.
