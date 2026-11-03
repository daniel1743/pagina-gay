# R2_1 — Canonical Proposal vs Fresh PSQL Draft

Owner: Daniel. Packet: `CHACTIVO_V2_R2_1_NOTIFICATION_LOCKDOWN_EXECUTION_PREFLIGHT`.
Date: 2026-10-22 (America/Santiago). Production project: `uvggszuvxdrdbaaedqyr`.
Mode: execution preflight only. This document resolves the duplicated R2_1 SQL artifacts.

## 1. Artifacts in collision

| Lane | Artifact | SHA-256 | Bytes | Executable? |
| --- | --- | --- | --- | --- |
| Canonical review (R2) | `R2_NOTIFICATION_LOCKDOWN_PROPOSAL.sql` | `e4d33fd3a56ca98daba20f10b8767b57a6de2223f6c11272e8c6fd146e1248e7` | 30,148 | No — unconditional `DRAFT_ONLY` latch |
| Canonical review (R2) | `R2_NOTIFICATION_LOCKDOWN_ROLLBACK.sql` | `fd212e2042a6607cb63b35a8ebd308a135c1fcc880d3ce58a5bcf1952e33d7be` | — | No — `DRAFT_ONLY` latch |
| Independent fresh PSQL draft | `R2_1_NOTIFICATION_LOCKDOWN_APPLY_DRAFT.sql` | `ce76825b0c368f17ed1e626c149043ce21f20ce2b8106c43e433d9114063b660` | 11,023 | No — `DRAFT_ONLY` latch |
| Independent fresh PSQL draft | `R2_1_NOTIFICATION_LOCKDOWN_ROLLBACK_DRAFT.sql` | `860f7d108b8c526287f65a6e6c342fe3f4f97590d17380902b4cfde8b251b9df` | 6,060 | No — draft |
| Collapsed executable candidate | `R2_1_NOTIFICATION_LOCKDOWN_EXECUTION_CANDIDATE.sql` | `5dd4dafcb3962fd47a9e153aa3f2c8c0e965e8e21e0d70b6770617e5a0e3028d` | 32,740 | Yes — production-bound |
| Collapsed executable rollback | `R2_1_NOTIFICATION_LOCKDOWN_ROLLBACK_CANDIDATE.sql` | `7303474be1d8af1afd9df373f97974b36cb1e91dbddd8d5928499cc1bd534305` | 32,502 | Yes — production-bound |

The candidates were built from the canonical review (`Source review: e4d33fd3…`) by binding a fresh
production snapshot. The two drafts were **not** concatenated, alternated, or executed.

## 2. Semantic proposal

All four artifacts express the same minimal containment:

1. `DROP POLICY "Anyone can create notifications" ON public.notifications;`
2. remove the table `INSERT` privilege from `anon`;
3. remove the table `INSERT` privilege from `authenticated`.

Nothing else: no column, RLS flag, other policy, other privilege, FK, index, trigger, Realtime
membership, function, or owner is changed.

### 2.1 Apply — exact statement forms

| Artifact | Mutations |
| --- | --- |
| Canonical proposal (line 121–122) | `DROP POLICY "Anyone can create notifications" …`; `REVOKE INSERT ON TABLE public.notifications FROM PUBLIC, anon, authenticated RESTRICT` |
| Fresh PSQL draft (line 179–180) | `DROP POLICY …`; `REVOKE INSERT ON TABLE public.notifications FROM anon, authenticated` |
| Execution candidate (line 124–127) | `DROP POLICY …`; `REVOKE INSERT … FROM PUBLIC RESTRICT`; `REVOKE INSERT … FROM anon RESTRICT`; `REVOKE INSERT … FROM authenticated RESTRICT` |

**Equivalence:** all three produce the same effective poststate. `PUBLIC` holds no `INSERT`
privilege in production — proven twice by `aclexplode` over `relacl` and every non-dropped
column ACL (`public_insert_aclexplode = []`, `public_column_insert_aclexplode = []`), and asserted
by the candidate before mutation. The `PUBLIC` revoke therefore removes nothing; it is a
defensive, provably inert statement, not a new grant or a restoration of `PUBLIC`.

The candidate's per-role split and `RESTRICT` are semantically identical to the proposal's
single multi-grantee statement. The fresh draft's omission of `PUBLIC` is also effective-equivalent
given the observed ACL, but it does not assert the absence of a `PUBLIC` grant before or after.
The candidate is stricter.

## 3. Guard and execution-surface differences

| Property | Canonical proposal | Fresh PSQL draft | Execution candidate (selected) |
| --- | --- | --- | --- |
| Draft latch | Unconditional abort | Unconditional abort | None — executable, but only for the exact bound production state |
| Destination identity | `current_database()`, server version | None | Exact JSON of database, database OID, server address, port, version, cluster name, target OID; `current_user = postgres` |
| Full prestate hash | `6018a83e…f8a3d9` | None (hand-written assertions) | `6018a83e…f8a3d9` (same normalized snapshot) |
| Invariant hash | `c10cdce0…88125` | None | `c10cdce0…88125` before and after |
| Advisory lock | No | No | `pg_advisory_xact_lock(20261022, 2201)` |
| Table lock | No | No | `LOCK TABLE … SHARE ROW EXCLUSIVE` |
| Timeouts | No | `lock_timeout` + `statement_timeout` | `statement_timeout`, `lock_timeout`, `idle_in_transaction_session_timeout` |
| Producer-set assertion | Hand assertions | Yes (`respond_private_request`, `send_private_message`, `send_private_request`) | Full catalog snapshot includes the function definitions and ACLs |
| Poststate assertions | Full normalized catalog | Policy set, privileges, service_role | Full normalized catalog + ACL + 7 remaining policies + PUBLIC absence + service_role/postgres INSERT |
| Re-runnable after a rollback | — | — | **No** — full hash includes policy OIDs; rollback recreates the policy with a new OID |

The candidate is a strict superset of both drafts on guards. Its only extra mutation is the
inert `PUBLIC` revoke inherited from the canonical proposal. No guard was weakened to make any
snapshot compatible.

## 4. Rollback equivalence

| Artifact | Mutations |
| --- | --- |
| Canonical rollback (line 120–121) | `GRANT INSERT … TO anon, authenticated`; `CREATE POLICY … AS PERMISSIVE FOR INSERT TO PUBLIC WITH CHECK (true)` |
| Rollback draft (line 97–104) | `CREATE POLICY …`; `GRANT INSERT … TO anon, authenticated` |
| Rollback candidate (line 124–126) | `CREATE POLICY …`; `GRANT INSERT … TO anon`; `GRANT INSERT … TO authenticated` |

All three restore the same vulnerable prestate: the original permissive `INSERT` policy for
`PUBLIC` with `CHECK (true)`, and `INSERT` for `anon` and `authenticated`. None grants `INSERT`
to `PUBLIC` (the original ACL never had it). The candidate's prestate assertions require the
post-lockdown state (policy absent, `anon`/`authenticated` `INSERT = false`, `PUBLIC` absent),
its poststate assertions require the exact original policy semantics and ACL, and it is bound to
the same destination identity and invariant hash. Rollback is **not authorized** and was not
executed against production.

## 5. Decision

**Selected as the single authoritative execution candidate:**
`R2_1_NOTIFICATION_LOCKDOWN_EXECUTION_CANDIDATE.sql`, SHA-256
`5dd4dafcb3962fd47a9e153aa3f2c8c0e965e8e21e0d70b6770617e5a0e3028d`.

Rationale:

- It is the only artifact that binds both the exact production destination and the full fresh
  prestate hash; both drafts are latched and cannot be executed.
- Its mutation set is semantically identical to the canonical proposal, including the `PUBLIC`
  revoke, which is proven inert.
- It carries the strongest pre- and poststate assertions, the advisory/table locks, and the
  timeout envelope.
- Its rollback counterpart restores the exact original semantics.

The two drafts remain in the tree only as review provenance. They must not be executed.

## 6. Superseding event: production was applied by a separate authorized packet

While this preflight was closing, an independent packet
(`CHACTIVO_V2_R2_1_NOTIFICATION_LOCKDOWN_PRODUCTION_APPLY`) reports that Daniel authorized and
executed **this exact candidate** (`5dd4dafc…`) in production at `2026-10-22T20:57:24Z`
(transaction `1480`, HTTP 201). The resulting production state was confirmed by this session's
independent read-only capture at `2026-10-22T21:02:05Z`:

- policy `Anyone can create notifications` (OID 17557) absent; 7 policies remain;
- `anon` and `authenticated` `INSERT = false` (table and all 13 columns);
- `postgres` and `service_role` `INSERT = true`;
- no `PUBLIC` table/column `INSERT`;
- all other captured surfaces unchanged.

Consequences:

- The candidate's full prestate guard (`6018a83e…`) now correctly aborts; **do not re-run it**.
- No production apply authorization is requested by this preflight: the apply already happened
  under a separate authorization.
- The rollback candidate is technically applicable to the current poststate but is **not
  authorized**; it would deliberately reopen the exposure. It must not be executed without a new,
  explicit owner authorization.
- This preflight records the event and its independent corroboration; it does not claim the
  application as its own mutation and does not reclassify it as a preflight-only action.
