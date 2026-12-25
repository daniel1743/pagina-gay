# V2 · PRINCIPAL500 · QA Application Consumption Certification · R1

**Gate:** `V2_PRINCIPAL500_QA_APPLICATION_CONSUMPTION_CERTIFICATION_R1`
**Owner:** CIAN / AGENTE 1
**Mode:** `READ_ONLY QA + LOCAL APPLICATION CONTRACT VALIDATION`
**Date:** 2026-11-03
**QA target:** `lbabocnkvdxjuddbaarn`
**Production:** `uvggszuvxdrdbaaedqyr` — **not contacted, not changed**

> The gate text spells the QA ref with an extra `a` (`...baaarn`, 21 chars).
> The credentials file, the QA import receipts and 216 preserved artifacts use
> the canonical 20-char ref `lbabocnkvdxjuddbaarn`, which is where the 500 rows
> live. This audit accepts only that canonical ref and rejects every other ref,
> including Production. The literal gate spelling is recorded as a
> verification limitation, not silently ignored.

---

## Verdict

**`PARTIAL / NAMED_PRINCIPAL500_CONSUMPTION_FAILURES`**

The frozen corpus is intact and the PostgREST data plane serves all 500 rows,
but the real browser read path does **not** deliver them to the room:

1. **CRITICAL** — `public.message_reactions` is missing in QA (`PGRST205`).
   `hydrateMessageReactions` throws, `getRoomMessages` catches and returns an
   empty list, so the principal room renders **0 messages** through the
   Supabase chat path.
2. **HIGH** — the public principal room reads only the latest 100 rows and has
   no cursor; 400 of the 500 imported messages are unreachable.
3. **HIGH** — the browser write payload always includes `reply_to`, but the QA
   messages schema exposes `reply_to_id` and no `reply_to` column. A new
   message through that path is predicted to fail (no write was attempted).
4. **MEDIUM** — 33 historical replies carry `reply_to_id`; the mapper reads only
   `reply_to || replyTo`, so all 33 quoted targets are lost. No crash.

Everything else in the contract is sound: 500/500 rows, 0 duplicates, 33/33
reply targets resolve inside the batch, null authors are safe, the VM shape is
exact, legacy metadata does not reach the VM, and ordering is monotonic.

---

## At a glance

| Metric | Value |
|---|---|
| Imported rows in QA | **500** |
| Batch | `principal500-qa-retry-r1-20261103-1210` |
| Rows seen / unique / duplicates / missing | **500 / 500 / 0 / 0** |
| Replies / resolved targets | **33 / 33** |
| Replies outside batch / self replies | **0 / 0** |
| Reply quotes rendered by the app | **0 / 33** |
| Profiles | **36** |
| OPIN posts / comments | **0 / 0** |
| Principal room | exists, active |
| Corpus hashes | **4/4 MATCH** |
| App request | 200, 100 rows (latest window) |
| App messages delivered to the room | **0** (reactions dependency 404) |
| First page / max page / full traversal | **203 ms / 268 ms / 1095 ms** |
| Runtime errors | **0** |
| Network calls | **30** (GET 14, HEAD 16) |
| Writes performed | **0** |
| Production contacted | **NO** |
| QA changed by this gate | **NO** |

---

## What this package contains

| File | Role |
|---|---|
| `QA_APPLICATION_CONSUMPTION_AUDIT.mjs` | Read-only QA audit. GET/HEAD only, QA ref guard, corpus hashes, precheck, app-request reproduction, full traversal, reply/author/shape/legacy/integrity/performance audits. |
| `LOCAL_CONTRACT_TESTS.mjs` | 24 pure local tests. `fetch` is replaced by a rejecting counter; `NETWORK_CALLS 0`. |
| `CONSUMPTION_AUDIT_OUTPUT.json` | Machine-readable evidence from the final QA run. No content, names or PII. |
| `LOCAL_TEST_OUTPUT.json` | 24/24 PASS, zero network. |
| `PRECHECK.md` | Gate precheck values. |
| `APPLICATION_READ_CONTRACT.md` | Exact browser read path and effective outcome. |
| `PAGINATION_AUDIT.md` | 100-row window, no cursor, coverage. |
| `TIMESTAMP_ORDER_AUDIT.md` | Distinctness and monotonic order. |
| `HISTORICAL_AUTHOR_AUDIT.md` | Null-author safety and snapshot boundary. |
| `REPLY_RENDER_CONTRACT_AUDIT.md` | 33 reply targets and quote loss. |
| `MESSAGE_SHAPE_AUDIT.md` | VM shape, new vs historical. |
| `LEGACY_METADATA_BOUNDARY.md` | Legacy columns vs VM. |
| `READ_PERFORMANCE.md` | Measured read timings. |
| `FINAL_DATA_INTEGRITY.md` | Fingerprints, counts, drift note. |
| `NAMED_GAPS.md` | The four named failures with evidence. |
| `STATUS.json` | Machine-readable gate status. |
| `SHA256SUMS.txt` | Integrity manifest for this package. |

---

## How to reproduce

```bash
# Read-only QA audit (requires .env.qa-temp.local at the project root)
node QA_APPLICATION_CONSUMPTION_AUDIT.mjs

# Pure local contract tests (no network)
node LOCAL_CONTRACT_TESTS.mjs
```

The audit refuses any target other than the canonical QA ref and aborts before
`fetch` on any method other than GET/HEAD.

---

## Scope honored

- No re-import, no corpus change, no frontend/backend change.
- No `src/`, `routes/`, `components/` or existing test edits.
- No Production contact of any kind.
- No SQL, DDL, RLS, Realtime, Photo, Storage, Norms or Git operations.
- No deploy, no push.
- No PII or message content written to evidence; only counts, shapes and hashes.

The four gaps are named and left untouched, as required by the gate.
