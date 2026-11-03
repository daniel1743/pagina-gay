#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verificador de recuentos de V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_2.md

Modo READ_ONLY: solo lee el documento. No toca codigo, SQL, Supabase ni Production.
Calcula las cifras leyendo las filas y las compara con las declaradas en el propio
documento. Cualquier discrepancia sale como FAIL con codigo de salida 1.

Diferencia con el verificador de R1_1: IN_PROGRESS_NOW ya no lleva ningun sumando
manual (es exactamente IN_PROGRESS_ROWS) y se anade el pendiente del switch, que
desde R1_2 ya no coincide con el total del switch porque hay filas cerradas.

Uso:  python -I V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_2_VERIFY.py [ruta.md]
Salida: lineas NAME = VALUE listas para pegar en el gate.
"""

import re
import sys
import collections

DOC = sys.argv[1] if len(sys.argv) > 1 else "V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_2.md"

STATUSES = [
    "OPEN",
    "IN_PROGRESS",
    "READY_FOR_VERIFICATION",
    "BLOCKED_BY_DEPENDENCY",
    "CLOSED",
    "DEFERRED_POST_LAUNCH",
]
LEVELS = [
    "LIVE_BACKEND_MEASURED",
    "QA_CERTIFIED",
    "CODE_MEASURED",
    "REPO_EVIDENCE_ONLY",
    "PRODUCT_DECISION",
    "OWNER_DECISION_PENDING",
    "EXTERNAL_CONTENT_PENDING",
]
FIELDS = [
    "BLOCKER_ID",
    "AREA",
    "DESCRIPTION",
    "EVIDENCE_LEVEL",
    "CURRENT_STATE",
    "OWNER_AGENT",
    "DEPENDENCY",
    "WHAT_CLOSES_IT",
    "PUBLIC_SWITCH_BLOCKER",
    "NEXT_GATE",
    "NOTES",
]

text = open(DOC, encoding="utf-8").read()

# --- filas del universo A: encabezados '### `BLK-...`' -----------------------
head = re.compile(r"^### `(BLK-[A-Z0-9-]+)`", re.M)
marks = list(head.finditer(text))
rows = {}
errors = []

for i, m in enumerate(marks):
    end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
    body = text[m.end():end]
    got = {}
    for line in body.splitlines():
        fm = re.match(r"\| `([A-Z_]+)` \| (.*?) \|\s*$", line)
        if fm and fm.group(1) in FIELDS and fm.group(1) not in got:
            got[fm.group(1)] = fm.group(2).strip().strip("`")
    rid = m.group(1)
    missing = [f for f in FIELDS if f not in got]
    if missing:
        errors.append("%s: campos ausentes %s" % (rid, missing))
    if rid in rows:
        errors.append("%s: id duplicado" % rid)
    if got.get("BLOCKER_ID") != rid:
        errors.append("%s: BLOCKER_ID=%r no coincide con el encabezado" % (rid, got.get("BLOCKER_ID")))
    rows[rid] = got

# --- universo B y universo C -------------------------------------------------
closed_ids = sorted(set(re.findall(r"`(CLOSED-\d{2})`", text)))
excluded_ids = sorted(set(re.findall(r"`(EXCLUIDO-\d{2})`", text)))

# --- validaciones de vocabulario --------------------------------------------
invalid_status = [r for r, d in rows.items() if d.get("CURRENT_STATE") not in STATUSES]
invalid_level = [r for r, d in rows.items() if d.get("EVIDENCE_LEVEL") not in LEVELS]
invalid_switch = [r for r, d in rows.items() if d.get("PUBLIC_SWITCH_BLOCKER") not in ("YES", "NO")]
unowned = [r for r, d in rows.items() if not d.get("OWNER_AGENT")]
misprefixed = [r for r in rows if not r.startswith("BLK-")]
leaked_closed = [r for r in rows if r in closed_ids]

# --- recuentos ---------------------------------------------------------------
total = len(rows)
by_state = collections.Counter(d.get("CURRENT_STATE") for d in rows.values())
by_level = collections.Counter(d.get("EVIDENCE_LEVEL") for d in rows.values())
by_switch = collections.Counter(d.get("PUBLIC_SWITCH_BLOCKER") for d in rows.values())
status_sum = sum(by_state[s] for s in STATUSES)

switch_rows = {r: d for r, d in rows.items() if d.get("PUBLIC_SWITCH_BLOCKER") == "YES"}
switch_by_state = collections.Counter(d.get("CURRENT_STATE") for d in switch_rows.values())
switch_sum = sum(switch_by_state[s] for s in STATUSES)

# Pendiente del switch = filas del switch que aun no estan cerradas ni diferidas.
# Desde R1_2 esto YA NO es igual a PUBLIC_SWITCH_BLOCKER_YES_TOTAL.
switch_pending = (
    switch_by_state["OPEN"]
    + switch_by_state["IN_PROGRESS"]
    + switch_by_state["READY_FOR_VERIFICATION"]
    + switch_by_state["BLOCKED_BY_DEPENDENCY"]
)

# vistas de espera: accionable (OPEN/IN_PROGRESS) frente a dueno asignado (todos)
actionable = {r: d for r, d in switch_rows.items() if d.get("CURRENT_STATE") in ("OPEN", "IN_PROGRESS")}
wait_owner = collections.Counter(d.get("OWNER_AGENT") for d in actionable.values())
owner_view = collections.Counter(d.get("OWNER_AGENT") for d in switch_rows.values())

# IN_PROGRESS_NOW = IN_PROGRESS_ROWS. Sin sumandos manuales: esa era la deuda de R1_1.
in_progress_now = by_state["IN_PROGRESS"]

# eventos del delta: filas numeradas de la tabla de la seccion 0.6
delta_block = re.search(r"## 0\.6 .*?(?=\n## |\n# )", text, re.S)
sync_events = len(re.findall(r"^\| \d+ \|", delta_block.group(0), re.M)) if delta_block else -1

repo_only = by_level["REPO_EVIDENCE_ONLY"]

computed = {
    "UNIVERSE_A_TOTAL_REGISTRY_ROWS": total,
    "TOTAL_REGISTRY_ROWS": total,
    "OPEN_ROWS": by_state["OPEN"],
    "IN_PROGRESS_ROWS": by_state["IN_PROGRESS"],
    "READY_FOR_VERIFICATION_ROWS": by_state["READY_FOR_VERIFICATION"],
    "BLOCKED_BY_DEPENDENCY_ROWS": by_state["BLOCKED_BY_DEPENDENCY"],
    "CLOSED_ROWS": by_state["CLOSED"],
    "DEFERRED_POST_LAUNCH_ROWS": by_state["DEFERRED_POST_LAUNCH"],
    "STATUS_SUM": status_sum,
    "PUBLIC_SWITCH_BLOCKER_YES_TOTAL": by_switch["YES"],
    "PUBLIC_SWITCH_BLOCKER_NO_TOTAL": by_switch["NO"],
    "OPEN_SWITCH_BLOCKERS": switch_by_state["OPEN"],
    "IN_PROGRESS_SWITCH_BLOCKERS": switch_by_state["IN_PROGRESS"],
    "READY_SWITCH_BLOCKERS": switch_by_state["READY_FOR_VERIFICATION"],
    "BLOCKED_SWITCH_BLOCKERS": switch_by_state["BLOCKED_BY_DEPENDENCY"],
    "CLOSED_SWITCH_BLOCKERS": switch_by_state["CLOSED"],
    "DEFERRED_SWITCH_BLOCKERS": switch_by_state["DEFERRED_POST_LAUNCH"],
    "SWITCH_STATUS_SUM": switch_sum,
    "SWITCH_BLOCKERS_PENDING": switch_pending,
    "WAITING_AGENT1": wait_owner["AGENT1"],
    "WAITING_AGENT2": wait_owner["AGENT2"],
    "WAITING_OWNER": wait_owner["OWNER"],
    # atributo, no cubo accionable: filas del switch cuyo desbloqueo depende de
    # contenido externo, en cualquier estado. Hoy = las dos filas EXTERNAL.
    "WAITING_EXTERNAL_LEGAL_CONTENT": owner_view["EXTERNAL"],
    "OWNER_VIEW_AGENT1": owner_view["AGENT1"],
    "OWNER_VIEW_AGENT2": owner_view["AGENT2"],
    "OWNER_VIEW_OWNER": owner_view["OWNER"],
    "OWNER_VIEW_EXTERNAL": owner_view["EXTERNAL"],
    "UNIVERSE_B_HISTORICAL_CLOSED_REFERENCES": len(closed_ids),
    "HISTORICAL_CLOSED_REFERENCES": len(closed_ids),
    "EXCLUDED_BY_OWNER_DECISION": len(excluded_ids),
    "STATUS_SYNC_EVENTS_APPLIED": sync_events,
    "IN_PROGRESS_NOW": in_progress_now,
    "REPO_ONLY_RISKS_REQUIRING_LIVE_CONFIRMATION": repo_only,
    "UNOWNED_ROWS": len(unowned),
    "INVALID_STATUS": len(invalid_status),
    "INVALID_EVIDENCE_LEVEL": len(invalid_level),
    "CODE_MEASURED": by_level["CODE_MEASURED"],
    "REPO_EVIDENCE_ONLY": by_level["REPO_EVIDENCE_ONLY"],
    "OWNER_DECISION_PENDING": by_level["OWNER_DECISION_PENDING"],
    "PRODUCT_DECISION": by_level["PRODUCT_DECISION"],
    "EXTERNAL_CONTENT_PENDING": by_level["EXTERNAL_CONTENT_PENDING"],
    "LIVE_BACKEND_MEASURED": by_level["LIVE_BACKEND_MEASURED"],
    "QA_CERTIFIED": by_level["QA_CERTIFIED"],
}

# --- cifras declaradas en los bloques cercados del documento -----------------
declared = collections.defaultdict(list)
for block in re.findall(r"```(.*?)```", text, re.S):
    for line in block.splitlines():
        m = re.match(r"\s*([A-Z][A-Z0-9_]+)\s*=\s*(\d+)\s*$", line)
        if m:
            declared[m.group(1)].append(int(m.group(2)))

declared_mismatch = []
for name, value in computed.items():
    for got in declared.get(name, []):
        if got != value:
            declared_mismatch.append("%s declarado %d != calculado %d" % (name, got, value))

# --- invariantes del gate ----------------------------------------------------
fe01 = rows.get("BLK-FE-01", {})
not01 = rows.get("BLK-NOT-01", {})
fe05 = rows.get("BLK-FE-05", {})
photo03 = rows.get("BLK-PHOTO-03", {})

checks = []
checks.append(("STATUS_SUM_EQUALS_TOTAL_REGISTRY_ROWS", status_sum == total))
checks.append(("SWITCH_BLOCKER_COUNT_RECONCILES", switch_sum == by_switch["YES"] and (by_switch["YES"] + by_switch["NO"]) == total))
checks.append(("SWITCH_BLOCKERS_PENDING_RECONCILES",
               switch_pending == switch_sum - switch_by_state["CLOSED"] - switch_by_state["DEFERRED_POST_LAUNCH"]))
checks.append(("SWITCH_PENDING_NOT_EQUAL_TO_SWITCH_TOTAL", switch_pending < switch_sum))
checks.append(("IN_PROGRESS_NOW_EQUALS_IN_PROGRESS_ROWS", in_progress_now == by_state["IN_PROGRESS"]))
checks.append(("WAITING_BUCKETS_SUM_TO_ACTIONABLE", (wait_owner["AGENT1"] + wait_owner["AGENT2"] + wait_owner["OWNER"]) == len(actionable)))
checks.append(("OWNER_VIEW_SUMS_TO_SWITCH", sum(owner_view.values()) == switch_sum))
checks.append(("STATUS_SYNC_EVENTS_SIX", sync_events == 6))
checks.append(("FE01_CLOSED_AND_SWITCH", fe01.get("CURRENT_STATE") == "CLOSED" and fe01.get("PUBLIC_SWITCH_BLOCKER") == "YES"))
checks.append(("FE05_IN_PROGRESS", fe05.get("CURRENT_STATE") == "IN_PROGRESS"))
checks.append(("NOT01_CLOSED_OUTSIDE_SWITCH", not01.get("CURRENT_STATE") == "CLOSED" and not01.get("PUBLIC_SWITCH_BLOCKER") == "NO"))
checks.append(("PHOTO03_CONDITIONAL_NOT_SWITCH", photo03.get("PUBLIC_SWITCH_BLOCKER") == "NO" and photo03.get("CURRENT_STATE") == "BLOCKED_BY_DEPENDENCY"))
checks.append(("UNOWNED_ROWS_ZERO", not unowned))
checks.append(("INVALID_STATUS_ZERO", not invalid_status))
checks.append(("INVALID_EVIDENCE_LEVEL_ZERO", not invalid_level))
checks.append(("INVALID_SWITCH_VALUE_ZERO", not invalid_switch))
checks.append(("MISPREFIXED_ROWS_ZERO", not misprefixed))
checks.append(("CLOSED_IDS_NOT_IN_REGISTRY", not leaked_closed))
checks.append(("CLOSED_REFERENCES_THIRTEEN", len(closed_ids) == 13))
checks.append(("EXCLUDED_FIVE", len(excluded_ids) == 5))
checks.append(("DECLARED_EQUALS_COMPUTED", not declared_mismatch and not errors))

failed = [name for name, ok in checks if not ok]

out = []
out.append("DOC = %s" % DOC)
out.append("")
for name, value in computed.items():
    out.append("%s = %d" % (name, value))
out.append("")
for name, ok in checks:
    out.append("%s = %s" % (name, "YES" if ok else "NO"))
out.append("")
for name in ("OPEN", "IN_PROGRESS", "READY_FOR_VERIFICATION", "BLOCKED_BY_DEPENDENCY", "CLOSED", "DEFERRED_POST_LAUNCH"):
    out.append("STATE_%s = %d" % (name, by_state[name]))
out.append("")
for e in errors:
    out.append("ROW_ERROR: " + e)
for e in declared_mismatch:
    out.append("DECLARED_MISMATCH: " + e)
if invalid_status:
    out.append("BAD_STATUS_ROWS: " + ", ".join(invalid_status))
if invalid_level:
    out.append("BAD_LEVEL_ROWS: " + ", ".join(invalid_level))
if invalid_switch:
    out.append("BAD_SWITCH_ROWS: " + ", ".join(invalid_switch))
if unowned:
    out.append("UNOWNED: " + ", ".join(unowned))
out.append("")
out.append("RESULT = %s" % ("PASS" if not failed else "FAIL"))
out.append("FAILED_CHECKS = %s" % (", ".join(failed) if failed else "NONE"))

print("\n".join(out))
sys.exit(0 if not failed else 1)
