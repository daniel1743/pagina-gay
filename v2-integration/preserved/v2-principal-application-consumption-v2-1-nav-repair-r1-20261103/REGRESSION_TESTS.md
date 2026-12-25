# Resultados de Pruebas de Regresión y Verificación

**Gate**: `V2_PRINCIPAL_APPLICATION_CONSUMPTION_AND_V2_1_NAV_REPAIR_R1`  
**Fecha**: 2026-11-03  

---

## 1. Verificador Canónico de CIAN (`PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs`)

Ejecución directa en node sin mutaciones:
`node v2-integration/preserved/v2-principal-application-consumption-repair-verifier-prep-r1-20261103/PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER.mjs`

```json
{
  "gate": "V2_PRINCIPAL_APPLICATION_CONSUMPTION_REPAIR_VERIFIER_PREP_R1",
  "owner": "CIAN / AGENTE 1",
  "mode": "READ_ONLY_LOCAL_VERIFIER_PREPARATION",
  "source_inventory": {
    "chat_service": {
      "rel": "src/services/supabaseChatService.js",
      "sha256": "0453aa9f24b8985397e0a6d00256e03ff76579b9527560fa47709251f193b79b",
      "bytes": 22576
    }
  },
  "checks": {
    "REACTIONS_FAIL_SOFT": {
      "gap": "GAP-01",
      "status": "PASS",
      "code": "BASE_MESSAGES_RENDER_WITHOUT_REACTIONS_TABLE",
      "executed": true,
      "evidence": {
        "delivered_messages": 100,
        "expected_page_size": 100,
        "reactions_error_observed": false,
        "error_code": null,
        "all_reactions_default": true,
        "base_messages_render": true,
        "hydration_has_try_catch": true,
        "hydration_has_unguarded_throw": false,
        "read_catch_returns_empty": true,
        "network_calls": 0,
        "fake_client_only": true
      }
    },
    "PAGINATION_AVAILABLE": {
      "gap": "GAP-02",
      "status": "PASS",
      "code": "PAGINATION_REACHES_FULL_CORPUS",
      "executed": true,
      "evidence": {
        "read_function": "getRoomMessages",
        "parameter_names": ["roomId", "limit", "cursor"],
        "cursor_parameter_present": true,
        "next_token_in_source": true,
        "hard_cap_100": false,
        "pages": 6,
        "page_size_requested": 100,
        "page_sizes": [100, 100, 100, 100, 100, 0],
        "expected_rows": 500,
        "reachable_rows": 500,
        "unique_rows": 500,
        "duplicates": 0,
        "missing": 0,
        "cursor_loop": false,
        "cursor_derived_from_last_row": false,
        "coverage_percent": 100,
        "error_code": null,
        "network_calls": 0,
        "fake_client_only": true
      }
    },
    "REPLY_WRITE_CONTRACT": {
      "gap": "GAP-03",
      "status": "PASS",
      "code": "WRITE_CONTRACT_USES_REPLY_TO_ID",
      "executed": true,
      "evidence": {
        "validate_function_present": true,
        "send_function_present": true,
        "validate_payload_keys": ["content", "media_bucket", "media_mime", "media_path", "media_size", "message_type", "reply_to_id"],
        "validate_reply_to_id": true,
        "validate_reply_to": false,
        "insert_payload_keys": ["author_id", "client_id", "content", "media_bucket", "media_mime", "media_path", "media_size", "message_type", "reply_to_id", "room_id"],
        "insert_reply_to_id": true,
        "insert_reply_to": false,
        "reply_to_id_matches_target": true,
        "validate_error": null,
        "send_error": null,
        "insert_captured": true,
        "remote_write": false,
        "fake_client_only": true,
        "network_calls": 0
      }
    },
    "REPLY_READ_CONTRACT": {
      "gap": "GAP-04",
      "status": "PASS",
      "code": "HISTORICAL_REPLIES_RENDERABLE_33_33",
      "executed": true,
      "evidence": {
        "corpus_rows": 40,
        "reply_rows": 33,
        "messages_read": 40,
        "mapped_reply_objects": 33,
        "resolved_targets": 33,
        "unresolved_targets": 0,
        "unresolved_content": 0,
        "wrong_ids": 0,
        "targets_missing": 0,
        "reply_rows_not_read": 0,
        "renderable": "33/33",
        "ui_quote_renderer": true,
        "mapper_reads_reply_to_id": true,
        "error_code": null,
        "network_calls": 0,
        "fake_client_only": true,
        "pii_in_evidence": false
      }
    }
  },
  "gaps_covered": "4/4",
  "checks_passed": 4,
  "checks_failed": 0,
  "verifier_ready": true,
  "final_verdict": "PRINCIPAL_CONSUMPTION_REPAIR_VERIFIER_READY"
}
```

---

## 2. Suites de Pruebas Automatizadas (Vitest)

Ejecución de las 8 suites dirigidas:
```bash
bun vitest run \
  src/test/principal-consumption-nav-repair.test.tsx \
  src/test/chat-magic-fidelity-recovery.test.tsx \
  src/test/chat-magic-visual-port.test.tsx \
  src/test/public-copy-factual-reconciliation.test.tsx \
  src/test/nonfunctional-control-cleanup.test.tsx \
  src/test/v2-1-entrypoint-isolation-regression.test.tsx \
  src/test/hidden-surfaces.test.tsx \
  src/test/route-coverage.test.tsx
```

### Resumen:
- **Test Files**: 8 passed (8/8)
- **Tests**: 74 passed (74/74)
- **Duración**: 34.25s

Detalle por archivo:
1. `src/test/principal-consumption-nav-repair.test.tsx`: 8 tests PASS
2. `src/test/chat-magic-fidelity-recovery.test.tsx`: 11 tests PASS
3. `src/test/chat-magic-visual-port.test.tsx`: 13 tests PASS
4. `src/test/v2-1-entrypoint-isolation-regression.test.tsx`: 7 tests PASS
5. `src/test/hidden-surfaces.test.tsx`: 15 tests PASS
6. `src/test/route-coverage.test.tsx`: 7 tests PASS
7. `src/test/nonfunctional-control-cleanup.test.tsx`: 7 tests PASS
8. `src/test/public-copy-factual-reconciliation.test.tsx`: 6 tests PASS

---

## 3. Verificación de Tipos TypeScript (`tsgo --noEmit`)

```text
$ tsgo --noEmit
Exit code: 0 (PASS - 0 errores)
```
