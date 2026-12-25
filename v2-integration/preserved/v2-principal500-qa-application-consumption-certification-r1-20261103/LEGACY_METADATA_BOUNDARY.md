# Legacy metadata boundary

## Columns transported by the app query

`selectMessage = '*'`, so the response includes every column. For the 500
imported rows, these legacy/import fields are present:

| Column | Non-null rows |
|---|---|
| `legacy_source` | 500 |
| `legacy_message_id` | 500 |
| `import_batch` | 500 |
| `imported_at` | 500 |
| `historical_author` | 500 |

`legacy_source` values: `["firebase"]`.
`import_batch` values: `["principal500-qa-retry-r1-20261103-1210"]`.

## VM boundary

`normalizeMessage` returns an explicit object and copies none of these fields.
Audit result:

| Item | Value |
|---|---|
| VM rows | 500 |
| VM rows containing a `legacy*`, `import_batch`, `imported_at` or `historical*` key | **0** |
| `vm_ignores_legacy_metadata` | **true** |

So legacy metadata does not reach the message VM or the UI. It does travel in
the HTTP response because of `select=*`.

## Historical author snapshot

`historical_author` is a JSON snapshot with these keys across the corpus:

```
identity_status
legacy_avatar_blurred
legacy_avatar_variant
legacy_display_name
profile_available
```

It is not consumed by the mapper and not rendered; the UI shows the neutral
`Usuario no disponible` placeholder for all 500 rows. The snapshot **is**
transported to the client by `select=*`. Values are not recorded in this
evidence.

This is a transport-level data-minimization observation for the API/schema
owner. It does not break consumption, and no change was made here.

## Boundary conclusion

| Layer | Legacy metadata |
|---|---|
| PostgREST response | present (by `select=*`) |
| `normalizeMessage` VM | **absent** |
| UI | **absent** |

The gate requirement "legacy metadata must not break or leak into the VM" is
met. A narrower projection would reduce transport exposure but is outside this
read-only gate.
