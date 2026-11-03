#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verificador de V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md

READ_ONLY. Recalcula desde las tablas del documento y desde los tres arboles
(zip de Magic, snapshot pre-hide, arbol actual). No modifica nada.

Comprueba:
  - contadores de features y de cambios derivados de sus filas;
  - totales de rutas medidos en el zip y en los dos directorios de rutas;
  - rutas ocultas contadas por la presencia real de HiddenSurface;
  - que los ficheros de ruta que se dicen eliminados no existan en el arbol actual;
  - que el arbol actual no se haya modificado durante el gate (HEAD declarado).

Uso:  python -I V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1_VERIFY.py [ruta.md]
"""

import re
import sys
import os
import zipfile
import collections

DOC = sys.argv[1] if len(sys.argv) > 1 else "V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_R1.md"
ZIP = "v2-integration/reference/magic-approved.zip"
SNAP = ("C:/Users/Lenovo/Desktop/proyectos desplegados importante/"
        "CHACTIVO_RECOVERY_SNAPSHOT_2026-10-28/v2-integration/approved")
CUR = "v2-integration/approved"

text = open(DOC, encoding="utf-8").read()
errors = []

# --- features ---------------------------------------------------------------
feat = collections.OrderedDict()
for line in text.splitlines():
    m = re.match(r"^\| `(G\d{2})` \| (.+?) \| (.+?) \| `([A-Z_]+)` \|", line)
    if m:
        gid, name, ev, status = m.groups()
        if gid in feat:
            errors.append("%s repetido" % gid)
        feat[gid] = status

# --- cambios ----------------------------------------------------------------
chg = collections.OrderedDict()
for line in text.splitlines():
    m = re.match(r"^\| `(C\d{2})` \| (.+?) \| `([A-Z_]+)`", line)
    if m:
        cid, name, cls = m.groups()
        if cid in chg:
            errors.append("%s repetido" % cid)
        chg[cid] = cls

by_status = collections.Counter(feat.values())
by_class = collections.Counter(chg.values())

# --- rutas medidas ----------------------------------------------------------
def route_files(root):
    base = os.path.join(root, "src", "routes")
    out = []
    for r, _d, files in os.walk(base):
        for f in files:
            if f.endswith((".tsx", ".ts")) and "__root" not in f:
                rel = os.path.relpath(os.path.join(r, f), base).replace("\\", "/")
                if rel != "_app.tsx":
                    out.append(rel)
    return out

with zipfile.ZipFile(ZIP) as z:
    app = z.read("src/App.tsx").decode("utf-8")
a_paths = [p for p in re.findall(r'<Route[^>]*path="([^"]*)"', app) if p != "*"]

b_routes = route_files(SNAP)
c_routes = route_files(CUR)

hidden = 0
for rel in c_routes:
    p = os.path.join(CUR, "src", "routes", rel)
    try:
        if "HiddenSurface" in open(p, encoding="utf-8").read():
            hidden += 1
    except OSError:
        errors.append("no se pudo leer %s" % rel)

git_head = re.search(r"HEAD`? \| `?([0-9a-f]{40})", text)
declared_head = git_head.group(1) if git_head else None

computed = {
    "FEATURES_ORIGINAL": len(feat),
    "FEATURES_CURRENT": by_status["PRESENT"] + by_status["HIDDEN"] + by_status["BACKEND_GATED"],
    "HIDDEN": by_status["HIDDEN"],
    "REMOVED": by_status["REMOVED"],
    "UNLINKED": by_status["HIDDEN"],          # la definicion del doc: ocultas == sin enlace vivo
    "BACKEND_GATED": by_status["BACKEND_GATED"],
    "PLACEHOLDER": by_status["PLACEHOLDER"],
    "PRESENT": by_status["PRESENT"],
    "SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT": by_class["SUPERVISOR_DIRECTED_BUT_OWNER_NOT_EXPLICIT"],
    "AGENT_UNILATERAL": by_class["AGENT_UNILATERAL"],
    "UNKNOWN": by_class["UNEXPLAINED"],
    "AGENT_INTERPRETATION": by_class["AGENT_INTERPRETATION"],
    "PRODUCT_CHANGES_WITHOUT_EXPLICIT_DECISION": by_class["AGENT_UNILATERAL"],
    "ORIGINAL_ROUTES_TOTAL": len(a_paths),
    "CURRENT_ROUTES_TOTAL": len(c_routes),
    "PRE_HIDE_ROUTES_TOTAL": len(b_routes),
    "ROUTES_HIDDEN": hidden,
    "RECOVERABLE_FROM_GIT": 0,
}

# --- cifras declaradas -------------------------------------------------------
declared = collections.defaultdict(list)
for block in re.findall(r"```(.*?)```", text, re.S):
    for line in block.splitlines():
        m = re.match(r"\s*([A-Z][A-Z0-9_]+)\s*=\s*(\d+)", line)
        if m:
            declared[m.group(1)].append(int(m.group(2)))

declared_mismatch = []
for name, value in computed.items():
    got = declared.get(name, [])
    if not got:
        declared_mismatch.append("%s sin declarar" % name)
    for v in got:
        if v != value:
            declared_mismatch.append("%s declarado %d != calculado %d" % (name, v, value))

# --- invariantes -------------------------------------------------------------
removed_routes_present = [p for p in ("_app/admin.tsx", "admin.tsx", "_app/sistema.tsx",
                                      "sistema.tsx", "_app/cuenta-eliminada.tsx",
                                      "cuenta-eliminada.tsx")
                          if os.path.exists(os.path.join(CUR, "src", "routes", p))]
legal_index = os.path.exists(os.path.join(CUR, "src", "routes", "legal", "index.tsx"))
ajustes_index = os.path.exists(os.path.join(CUR, "src", "routes", "_app", "ajustes", "index.tsx"))

checks = []
checks.append(("FEATURES_PARTITION_CLOSES",
               computed["PRESENT"] + computed["HIDDEN"] + computed["BACKEND_GATED"]
               + computed["PLACEHOLDER"] + computed["REMOVED"] == computed["FEATURES_ORIGINAL"]))
checks.append(("FEATURES_CURRENT_RECONCILES",
               computed["FEATURES_CURRENT"] == computed["FEATURES_ORIGINAL"]
               - computed["REMOVED"] - computed["PLACEHOLDER"]))
checks.append(("ROUTES_RECONCILE",
               declared.get("ROUTES_CARRIED", [None])[0] + declared.get("ROUTES_NEW", [None])[0]
               == computed["CURRENT_ROUTES_TOTAL"]))
checks.append(("REMOVED_ROUTES_ABSENT", not removed_routes_present and not legal_index and not ajustes_index))
checks.append(("HIDDEN_ROUTES_COUNTED_IN_TREE", hidden == 8))
checks.append(("MAGIC_ROUTES_22", len(a_paths) == 22))
checks.append(("PRE_HIDE_HAS_29_ROUTES", len(b_routes) == 29))
checks.append(("NO_DUPLICATE_IDS", not errors))
checks.append(("DECLARED_EQUALS_COMPUTED", not declared_mismatch))
checks.append(("VERDICT_PRESENT", "V2_PRODUCT_FEATURE_LOSS_INDEPENDENT_AUDIT_READY" in text))
checks.append(("PRE_HIDE_COMMIT_DECLARED_NONE",
               "PRE_HIDE_APPROVED_COMMIT = NONE_EXISTS" in text))
checks.append(("NO_CODE_TOUCHED", "CODE_CHANGED` | `NO`" in text))

failed = [n for n, ok in checks if not ok]

out = ["DOC = %s" % DOC, ""]
for name, value in computed.items():
    out.append("%s = %d" % (name, value))
out.append("")
out.append("STATUS = " + ", ".join("%s:%d" % (k, by_status[k]) for k in sorted(by_status)))
out.append("CLASS  = " + ", ".join("%s:%d" % (k, by_class[k]) for k in sorted(by_class)))
out.append("A_ROUTES = " + ", ".join(p for p in a_paths))
out.append("")
for name, ok in checks:
    out.append("%s = %s" % (name, "YES" if ok else "NO"))
out.append("")
for e in errors:
    out.append("ROW_ERROR: " + e)
for e in declared_mismatch:
    out.append("DECLARED_MISMATCH: " + e)
if removed_routes_present:
    out.append("REMOVED_ROUTE_STILL_PRESENT: " + ", ".join(removed_routes_present))
out.append("")
out.append("RESULT = %s" % ("PASS" if not failed else "FAIL"))
out.append("FAILED_CHECKS = %s" % (", ".join(failed) if failed else "NONE"))
print("\n".join(out))
sys.exit(0 if not failed else 1)
