# Gate 7 — MORADO Principal Production preflight

## Dictamen

`DECLARED_VERDICT = PARTIAL / NAMED_PRODUCTION_DEPENDENCIES`

`ACTUAL_VERDICT = PARTIAL_EVIDENCE`

## Claims corroborados por artefactos

El paquete reporta GET-only contra Production `uvggszuvxdrdbaaedqyr` y QA `lbabocnkvdxjuddbaarn`:

- Production tiene `rooms`, `messages`, 10 salas activas y fila `principal` activa.
- `rooms.is_public` falta y el probe devuelve `42703`.
- `messages` tiene 0 filas, conserva `username` requerido por OpenAPI y carece de `legacy_source`/`historical_author`.
- Faltan `is_eligible`, onboarding, `product_rules`, `person_card`, foto y columnas de elegibilidad.
- `anon` recibe `42501` en rooms/messages.

## Clasificación de confianza

Los conteos y columnas PostgREST son evidencia remota reportada en `recon.json`/`recon-rooms.json`, consistente con los informes. Sin embargo, no se ejecutó una lectura independiente en esta auditoría y no hay canal SQL local para verificar `pg_policies`, grants authenticated, constraints, indexes o triggers.

Por regla forense, esas partes quedan:

```text
UNVERIFIED_REMOTE_CLAIM = RLS, grants authenticated, policy text, constraints, indexes, triggers
```

No se convierten automáticamente en falsos.

## Impacto

Production no puede recibir el contrato Principal certificado sólo con las tablas base. No hay base para declarar `READY`; faltan migraciones y una promoción ordenada. Los objetos ajenos `advisor_sessions`/`tarot_cards` están correctamente clasificados como no tocar.

## Recomendación

Owner: MORADO. Capturar catálogo read-only, comparar contra QA certificado y cerrar primero `rooms.is_public`, compatibilidad de messages y sustrato de elegibilidad/photo/person_card. No usar el dato `anon denied` como prueba de RLS autenticado.
