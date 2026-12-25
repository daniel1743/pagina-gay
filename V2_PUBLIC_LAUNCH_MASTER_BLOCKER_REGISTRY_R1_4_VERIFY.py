#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verificador de recuentos de V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md

Modo READ_ONLY: solo lee documentos. No toca codigo, SQL, Supabase ni Production.
Calcula las cifras leyendo las filas y las compara con las declaradas en el propio
documento. Cualquier discrepancia sale como FAIL con codigo de salida 1.

Novedades de R1_4 respecto del verificador de R1_3:
  - el invariante FE05_STILL_IN_PROGRESS se sustituye por FE05_CLOSED_CODE_MEASURED;
  - se cuenta un segundo bloque de deltas, el de R1_4 (seccion 0.11), sin tocar el
    contador historico de R1_3 (seccion 0.10), que sigue en nueve;
  - se comprueba que R1_3 sigue intacto en disco: su fila BLK-FE-05 debe seguir en
    IN_PROGRESS, porque un delta se aplica en una revision nueva, nunca editando la
    revision ya aceptada.

Uso:  python -I V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4_VERIFY.py [ruta.md]
Salida: lineas NAME = VALUE listas para pegar en el gate.
"""

import os
import re
import sys
import collections

DOC = sys.argv[1] if len(sys.argv) > 1 else "V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_4.md"
PREVIOUS = os.path.join(os.path.dirname(os.path.abspath(DOC)), "V2_PUBLIC_LAUNCH_MASTER_BLOCKER_REGISTRY_R1_3.md")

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

# Manifiesto forense aceptado en el gate. El documento declara estas cifras en
# la seccion 0.8; aqui se comprueba que no se hayan desviado de lo aceptado.
MANIFEST_EXPECTED = {
    "TOTAL_BACKEND_ARTIFACTS": 242,
    "SQL_ARTIFACTS": 238,
    "NON_SQL_SOURCE_ARTIFACTS": 4,
    "P0_REQUIRED_ARTIFACTS": 11,
    "P0_REQUIRED_APPLICATION_ARTIFACTS": 8,
    "P0_REQUIRED_VERIFIER_ARTIFACTS": 3,
    "SUPERSEDED_ARTIFACTS": 11,
    "CANONICAL_SOURCE_MISSING_COUNT": 8,
    "TOTAL_REQUIRED_TABLES": 15,
    "TOTAL_REQUIRED_FUNCTIONS": 36,
    "TOTAL_REQUIRED_BUCKETS": 5,
}


def parse_rows(text):
    """Filas del universo A: encabezados '### `BLK-...`'."""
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
    return rows, errors


text = open(DOC, encoding="utf-8").read()
rows, errors = parse_rows(text)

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

switch_pending = (
    switch_by_state["OPEN"]
    + switch_by_state["IN_PROGRESS"]
    + switch_by_state["READY_FOR_VERIFICATION"]
    + switch_by_state["BLOCKED_BY_DEPENDENCY"]
)

actionable = {r: d for r, d in switch_rows.items() if d.get("CURRENT_STATE") in ("OPEN", "IN_PROGRESS")}
wait_owner = collections.Counter(d.get("OWNER_AGENT") for d in actionable.values())
owner_view = collections.Counter(d.get("OWNER_AGENT") for d in switch_rows.values())

in_progress_now = by_state["IN_PROGRESS"]

# --- eventos: cada seccion cuenta su propia tabla ----------------------------
def section_rows(start_heading, stop_pattern):
    m = re.search(start_heading + r".*?(?=" + stop_pattern + r")", text, re.S)
    return len(re.findall(r"^\| \d+ \|", m.group(0), re.M)) if m else -1

sync_events = section_rows(r"## 0\.6 ", r"\n## ")
delta_events = section_rows(r"## 0\.10 ", r"\n## |\n# ")
r14_events = section_rows(r"## 0\.11 ", r"\n## |\n# ")

# notas que quedaron describiendo trabajo en vuelo
stale_measurement = [r for r, d in rows.items() if "En medición" in d.get("NOTES", "")]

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
    "WAITING_EXTERNAL_LEGAL_CONTENT": owner_view["EXTERNAL"],
    "OWNER_VIEW_AGENT1": owner_view["AGENT1"],
    "OWNER_VIEW_AGENT2": owner_view["AGENT2"],
    "OWNER_VIEW_OWNER": owner_view["OWNER"],
    "OWNER_VIEW_EXTERNAL": owner_view["EXTERNAL"],
    "UNIVERSE_B_HISTORICAL_CLOSED_REFERENCES": len(closed_ids),
    "HISTORICAL_CLOSED_REFERENCES": len(closed_ids),
    "EXCLUDED_BY_OWNER_DECISION": len(excluded_ids),
    "STATUS_SYNC_EVENTS_APPLIED": sync_events,
    "STATUS_DELTA_EVENTS_APPLIED": delta_events,
    "R1_4_STATUS_DELTA_EVENTS_APPLIED": r14_events,
    "IN_PROGRESS_NOW": in_progress_now,
    "REPO_ONLY_RISKS_REQUIRING_LIVE_CONFIRMATION": by_level["REPO_EVIDENCE_ONLY"],
    "REPO_EVIDENCE_ONLY_COUNT": by_level["REPO_EVIDENCE_ONLY"],
    "OWNER_DECISION_PENDING_COUNT": by_level["OWNER_DECISION_PENDING"],
    "LIVE_BACKEND_MEASURED_COUNT": by_level["LIVE_BACKEND_MEASURED"],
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

# --- manifiesto forense: lo declarado tiene que ser lo aceptado --------------
manifest_bad = []
manifest_seen = 0
for name, expected in MANIFEST_EXPECTED.items():
    got = declared.get(name, [])
    if not got:
        manifest_bad.append("%s sin declarar" % name)
    else:
        manifest_seen += 1
        for value in got:
            if value != expected:
                manifest_bad.append("%s declarado %d != aceptado %d" % (name, value, expected))

# --- invariantes del gate ----------------------------------------------------
live00, live01 = rows.get("BLK-LIVE-00", {}), rows.get("BLK-LIVE-01", {})
live02, live03 = rows.get("BLK-LIVE-02", {}), rows.get("BLK-LIVE-03", {})
fe05 = rows.get("BLK-FE-05", {})
photo02, safety01 = rows.get("BLK-PHOTO-02", {}), rows.get("BLK-SAFETY-01", {})
photo03 = rows.get("BLK-PHOTO-03", {})
rules01, onb01 = rows.get("BLK-RULES-01", {}), rows.get("BLK-ONB-01", {})
req01, accept01 = rows.get("BLK-REQ-01", {}), rows.get("BLK-ACCEPT-01", {})
decisions_block = re.search(r"## 0\.9 .*?(?=\n## |\n# )", text, re.S)
decisions_text = decisions_block.group(0) if decisions_block else ""

# R1_3 no se edita: el delta se aplica en una revision nueva.
prev_rows = {}
if os.path.exists(PREVIOUS):
    prev_rows, _ = parse_rows(open(PREVIOUS, encoding="utf-8").read())
previous_untouched = (
    bool(prev_rows)
    and prev_rows.get("BLK-FE-05", {}).get("CURRENT_STATE") == "IN_PROGRESS"
    and len(prev_rows) == total
    and sum(1 for d in prev_rows.values() if d.get("CURRENT_STATE") == "CLOSED") == 2
)

checks = []
checks.append(("STATUS_SUM_EQUALS_TOTAL_REGISTRY_ROWS", status_sum == total))
checks.append(("SWITCH_BLOCKER_COUNT_RECONCILES", switch_sum == by_switch["YES"] and (by_switch["YES"] + by_switch["NO"]) == total))
checks.append(("SWITCH_PENDING_RECONCILES",
               switch_pending == switch_sum - switch_by_state["CLOSED"] - switch_by_state["DEFERRED_POST_LAUNCH"]))
checks.append(("IN_PROGRESS_NOW_EQUALS_IN_PROGRESS_ROWS", in_progress_now == by_state["IN_PROGRESS"]))
checks.append(("WAITING_BUCKETS_SUM_TO_ACTIONABLE", (wait_owner["AGENT1"] + wait_owner["AGENT2"] + wait_owner["OWNER"]) == len(actionable)))
checks.append(("OWNER_VIEW_SUMS_TO_SWITCH", sum(owner_view.values()) == switch_sum))
checks.append(("DELTA_EVENTS_NINE", delta_events == 9))
checks.append(("R1_4_DELTA_EVENTS_ONE", r14_events == 1))
checks.append(("SYNC_EVENTS_HISTORICAL_SIX", sync_events == 6))
# la recon terminada: dos filas medidas y abiertas, dos aun de repositorio
checks.append(("BACKEND_RECON_SYNCED",
               live00.get("EVIDENCE_LEVEL") == "LIVE_BACKEND_MEASURED"
               and live01.get("EVIDENCE_LEVEL") == "LIVE_BACKEND_MEASURED"
               and live02.get("EVIDENCE_LEVEL") == "REPO_EVIDENCE_ONLY"
               and live03.get("EVIDENCE_LEVEL") == "REPO_EVIDENCE_ONLY"
               and all(d.get("CURRENT_STATE") == "OPEN" for d in (live00, live01, live02, live03))
               and not stale_measurement))
checks.append(("CANONICAL_MANIFEST_SYNCED", not manifest_bad and manifest_seen == len(MANIFEST_EXPECTED)))
checks.append(("OWNER_DECISIONS_SYNCED",
               all(("`%s`" % x) in decisions_text for x in ("X-1", "X-2", "X-4"))
               and by_level["OWNER_DECISION_PENDING"] == 4))
checks.append(("LIVE00_IS_BACKEND_NOT_AVAILABLE", live00.get("PUBLIC_SWITCH_BLOCKER") == "YES"
               and "V2_BACKEND_P0_NOT_AVAILABLE" in live00.get("NOTES", "")))
checks.append(("SAFETY_PRECEDES_PHOTO_REVEAL",
               "BLK-SAFETY-01" in photo02.get("DEPENDENCY", "")
               and "BLK-CHAT-01" not in safety01.get("DEPENDENCY", "")))
checks.append(("PHOTO03_CONDITIONAL_NOT_SWITCH",
               photo03.get("PUBLIC_SWITCH_BLOCKER") == "NO"
               and photo03.get("CURRENT_STATE") == "BLOCKED_BY_DEPENDENCY"
               and "CONDITIONAL_ON_BACKEND_IMPLEMENTATION_AND_CERTIFICATION" in photo03.get("NOTES", "")))
checks.append(("X1_ON_RULES", "X-1" in rules01.get("NOTES", "")))
checks.append(("X2_ON_ONBOARDING", "X-2" in onb01.get("NOTES", "")))
checks.append(("X2_ON_ACCEPTANCE", "X-2" in accept01.get("NOTES", "")))
checks.append(("X4_ON_REQUESTS", "X-4" in req01.get("NOTES", "")))
# el delta de R1_4: la fila cerrada, con su nivel y con su gate
checks.append(("FE05_CLOSED_CODE_MEASURED",
               fe05.get("CURRENT_STATE") == "CLOSED"
               and fe05.get("EVIDENCE_LEVEL") == "CODE_MEASURED"
               and fe05.get("PUBLIC_SWITCH_BLOCKER") == "YES"
               and "ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1" in fe05.get("NEXT_GATE", "")
               and "ACCESSIBILITY_AND_DISABLED_STATE_CLOSURE_R1" in fe05.get("WHAT_CLOSES_IT", "")))
checks.append(("FE05_NOT_CLOSED_BY_INFERENCE",
               "DEFER_UNTIL_FEATURE_REOPEN" in fe05.get("NOTES", "")
               and "no la cierra por inferencia" in fe05.get("NOTES", "")))
checks.append(("CLOSED_ROWS_THREE", by_state["CLOSED"] == 3))
checks.append(("IN_PROGRESS_ROWS_ZERO", by_state["IN_PROGRESS"] == 0))
checks.append(("SWITCH_PENDING_TWENTY_EIGHT", switch_pending == 28))
checks.append(("CLOSED_SWITCH_TWO", switch_by_state["CLOSED"] == 2))
checks.append(("R1_3_NOT_EDITED", previous_untouched))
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
out.append("PREVIOUS = %s%s" % (PREVIOUS, "" if os.path.exists(PREVIOUS) else " (NO ENCONTRADO)"))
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
for e in manifest_bad:
    out.append("MANIFEST_MISMATCH: " + e)
if stale_measurement:
    out.append("STALE_IN_FLIGHT_NOTES: " + ", ".join(stale_measurement))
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
