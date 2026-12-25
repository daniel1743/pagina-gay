# STATIC_SAFETY_AUDIT

**Scope:** `principal500-qa-import-executor.mjs` and `EXECUTOR_TESTS.mjs`
**Result:** `CLEAN` for the categories below.

---

## 1 · Patterns searched

```text
hardcoded Production URL
hardcoded secrets / API keys / JWT / service-role literal
service_role literal value
.env values
Firebase SDK / network
child_process / exec / spawn
unsafe SQL
DELETE / TRUNCATE / DROP
broad UPDATE / DELETE
unexpected filesystem writes
content / PII printed
```

---

## 2 · Production URL

No Production URL is hardcoded. The only URL construction is:

```js
const base = `https://${targetRef}.supabase.co/rest/v1`;
```

and it runs only after `assertTargetRef()` accepts the QA ref. The Production
ref string `uvggszuvxdrdbaaedqyr` appears solely as the rejection constant and
in guard messages/tests.

---

## 3 · Secrets

The executor reads, in execute mode only:

```text
SUPABASE_SERVICE_ROLE_KEY
```

There is no key, token, JWT, password or `.env` value in the source. The literal
text `service_role` appears in comments, the usage string and the environment
variable name. It is not a secret value and cannot authenticate anything.

`.env` is never opened. `process.env` is used only for:

```text
SUPABASE_URL
SUPABASE_DB_URL
SUPABASE_SERVICE_ROLE_KEY
```

The tests use the literal `fake-service-role` in a negative test; it is not a
credential.

---

## 4 · Firebase

The words `firebase` and `chactivo-legacy` appear only as legacy provenance
labels written into rows and ledger entries:

```text
legacySource: 'firebase'
sourceSystem: 'firebase'
sourceProject: 'chactivo-legacy'
```

There is no Firebase import, SDK, credential or network call.

---

## 5 · Process execution and SQL

No `child_process`, `exec`, `execFile`, `spawn`, shell or SQL interpreter is
imported or invoked. Remote access is plain PostgREST over `fetch`.

No `DELETE`, `TRUNCATE`, `DROP`, DDL or broad update is constructed. The only
mutating calls are:

```text
POST  /messages
PATCH /messages?id=eq.<validated UUID>
POST  /import_ledger?on_conflict=source_system,entity_type,legacy_id
```

The PATCH is scoped to a single UUID that passed `UUID_RE`. There is no
`PATCH /messages?room_id=...`.

---

## 6 · Filesystem

The executor writes one local file, only in `--execute`:

```text
fs.writeFileSync(receiptPath, ...)
```

`--dry-run` writes nothing. The tests write fixtures only inside a
`mkdtemp` directory and remove it in a `finally` block.

---

## 7 · Output and PII

- Abort details use `safeRef()` (first 16 hex of a SHA-256), never content.
- The dry run returns aggregate counts only.
- `verifyPostImport()` returns counters and booleans only.
- `T21` constructs sentinel content and a sentinel display name, captures
  stdout/stderr, and asserts neither sentinel appears.
- The executor source contains no `console.log(`.
- Batch rows are never serialized to stdout.

---

## 8 · Network discipline

- Guards run before `createPostgrestTransport()`.
- The dry-run transport factory is trap-wired and its call count is reported.
- The transport tracks every call and aborts above 5000.
- Response bodies are not surfaced on HTTP errors; only method, path without
  query, status and a sanitized remote code.
- The test suite replaces `globalThis.fetch` with a throwing spy and reports
  `NETWORK_CALLS=0`.

---

## 9 · Residual risks (named, not hidden)

1. The executor trusts the operator-supplied `--target-ref`; it does not
   independently attest the remote instance. No network is made in this gate.
2. The execute path exists in the candidate. It is guarded, but it must remain
   uninvoked until the foundation is certified and a separate gate approves it.
3. `verifyPostImport()` treats a `profiles` count change as a fake-account
   signal; an unrelated concurrent profile change during the import window
   would fail verification. That is the safe direction (fail closed).
4. The ledger payload hash proves content consistency, not author identity.

---

## 10 · Verdict

```text
HARDCODED_PRODUCTION_URL = NONE
HARDCODED_SECRET         = NONE
SERVICE_ROLE_LITERAL     = NONE (name/comment only)
ENV_FILE_READ            = NONE
FIREBASE_SDK             = NONE
CHILD_PROCESS            = NONE
UNSAFE_SQL               = NONE
DELETE_TRUNCATE_DROP     = NONE
BROAD_UPDATE             = NONE
UNEXPECTED_FS_WRITE      = NONE (receipt, execute-only)
CONTENT_PRINTED          = NONE
STATIC_SAFETY_VERDICT    = CLEAN
```
