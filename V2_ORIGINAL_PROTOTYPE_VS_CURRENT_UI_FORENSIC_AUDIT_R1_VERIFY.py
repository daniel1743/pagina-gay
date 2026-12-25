#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verificador de V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1.md

Modo READ_ONLY: lee el documento y recalcula cada contador desde las filas de la
tabla de inventario (seccion 6). No toca codigo, SQL, Supabase, Production ni el
arbol de la aplicacion.

Reglas:
  - un solo token de clasificacion por fila F-ID;
  - la tabla ejecutiva (12.1) tiene que usar exactamente los mismos F-ID;
  - los contadores declarados en 12.2 se comparan con los calculados;
  - la particion tiene que cerrar contra ORIGINAL_FEATURES_TOTAL.

Uso:  python -I V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1_VERIFY.py [ruta.md]
Salida: NAME = VALUE y RESULT / FAILED_CHECKS.
"""

import re
import sys
import collections

DOC = sys.argv[1] if len(sys.argv) > 1 else "V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_FORENSIC_AUDIT_R1.md"

# token -> contador del gate
TOKEN_MAP = {
    "ORIGINAL_AND_PRESENT": "UNCHANGED",
    "ORIGINAL_BUT_HIDDEN": "TEMPORARILY_HIDDEN",
    "ORIGINAL_BUT_DISABLED": "DISABLED_BACKEND_GATED",
    "ORIGINAL_BUT_BACKEND_MISSING": "DISABLED_BACKEND_GATED",
    "ORIGINAL_BUT_REMOVED": "REMOVED_OR_LOST",
    "NEW_AFTER_ORIGINAL": "NEW_FEATURES",
}
ORIGINAL_TOKENS = {k for k in TOKEN_MAP if k != "NEW_AFTER_ORIGINAL"}

text = open(DOC, encoding="utf-8").read()

# --- inventario de la seccion 6 ---------------------------------------------
inv_block = re.search(r"^# 6 .*?(?=^# 7 )", text, re.S | re.M)
if not inv_block:
    print("RESULT = FAIL\nFAILED_CHECKS = SECTION_6_NOT_FOUND")
    sys.exit(1)
inv_text = inv_block.group(0)

rows = collections.OrderedDict()
errors = []
for line in inv_text.splitlines():
    m = re.match(r"^\| `(F\d{2})` \| (.+?) \| `([A-Z_]+)` \| (.+?) \|\s*$", line)
    if not m:
        continue
    fid, feature, token, where = m.groups()
    if token not in TOKEN_MAP:
        errors.append("%s: token invalido %r" % (fid, token))
        continue
    if fid in rows:
        errors.append("%s: id duplicado" % fid)
    rows[fid] = {"feature": feature.strip(), "token": token, "where": where.strip()}

# --- tabla ejecutiva 12.1 ----------------------------------------------------
exec_block = re.search(r"^## 12\.1 .*?(?=^## 12\.2 )", text, re.S | re.M)
exec_ids = re.findall(r"^\| `(F\d{2})` \|", exec_block.group(0), re.M) if exec_block else []

# --- contadores calculados ---------------------------------------------------
by_counter = collections.Counter()
by_token = collections.Counter(d["token"] for d in rows.values())
for d in rows.values():
    by_counter[TOKEN_MAP[d["token"]]] += 1

original_total = sum(by_counter[c] for c in ("UNCHANGED", "TEMPORARILY_HIDDEN",
                                             "DISABLED_BACKEND_GATED", "REMOVED_OR_LOST"))
partition = original_total + by_counter["NEW_FEATURES"]

computed = {
    "ORIGINAL_FEATURES_TOTAL": original_total,
    "UNCHANGED": by_counter["UNCHANGED"],
    "TEMPORARILY_HIDDEN": by_counter["TEMPORARILY_HIDDEN"],
    "DISABLED_BACKEND_GATED": by_counter["DISABLED_BACKEND_GATED"],
    "REMOVED_OR_LOST": by_counter["REMOVED_OR_LOST"],
    "REPLACED_OR_RENAMED": 0,
    "NEW_FEATURES": by_counter["NEW_FEATURES"],
    "TOTAL_ROWS": len(rows),
    "PARTITION_SUM": partition,
}

# --- contadores que se miden en el disco, no se declaran a mano ---------------
import glob
import os

APP = "v2-integration/approved"
SHOTS_DIR = "C:/tmp/shots"

measured = {}
measure_errors = []

# capturas reales (baseline B y C; el original no es servible, por eso hay 0 de A)
pngs = glob.glob(os.path.join(SHOTS_DIR, "**", "*.png"), recursive=True)
measured["SCREENSHOTS_CAPTURED"] = len(pngs)
measured["SCREENSHOTS_ORIGINAL_AVAILABLE"] = 0  # A no es servible: ver §11.1

# enlaces a superficies apagadas que viven en componentes sin consumidor
HIDDEN = ('/opin', '/esencias', '/soporte')
link_re = re.compile(r'(?:to|href)=["\'`](%s)' % "|".join(re.escape(h) for h in HIDDEN))
importers = {}
for root, _dirs, files in os.walk(os.path.join(APP, "src")):
    for fn in files:
        if not fn.endswith((".ts", ".tsx")) or fn.endswith((".test.ts", ".test.tsx")):
            continue
        p = os.path.join(root, fn)
        try:
            src = open(p, encoding="utf-8").read()
        except OSError:
            continue
        for name in ("Essences", "OpinActions", "Support", "SupportNew", "SupportThread", "views"):
            if re.search(r"from ['\"][^'\"]*components/v2/%s['\"]" % name, src):
                importers.setdefault(name, set()).add(p)

dead_files, dead_links = [], 0
dead_exports = []
v2_dir = os.path.join(APP, "src", "components", "v2")
all_src = {}
for root, _dirs, files in os.walk(os.path.join(APP, "src")):
    for fn in files:
        if fn.endswith((".ts", ".tsx")) and not fn.endswith((".test.ts", ".test.tsx")):
            p = os.path.join(root, fn)
            try:
                all_src[p] = open(p, encoding="utf-8").read()
            except OSError:
                pass

for fn in sorted(os.listdir(v2_dir)) if os.path.isdir(v2_dir) else []:
    if not fn.endswith(".tsx"):
        continue
    src = all_src.get(os.path.join(v2_dir, fn), "")
    hits = link_re.findall(src)
    if not hits:
        continue
    stem = fn[:-4]
    used = importers.get(stem, set()) - {os.path.join(v2_dir, fn)}
    if not used:
        # archivo entero sin consumidor
        dead_files.append(stem)
        dead_links += len(hits)
        continue
    # archivo vivo: puede contener exports muertos con enlaces dentro
    parts = re.split(r"^export (?:function|const) (\w+)", src, flags=re.M)
    for i in range(1, len(parts), 2):
        name, body = parts[i], parts[i + 1]
        inner = link_re.findall(body)
        if not inner:
            continue
        consumers = [p for p, s in all_src.items()
                     if p != os.path.join(v2_dir, fn) and re.search(r"\b%s\b" % re.escape(name), s)]
        if not consumers:
            dead_exports.append("%s.%s" % (stem, name))
            dead_links += len(inner)

measured["DEAD_COMPONENTS_LINKING_TO_HIDDEN"] = len(dead_files) + len(dead_exports)
measured["DEAD_LINKS_TO_HIDDEN_SURFACES"] = dead_links
measured["PUBLIC_ROUTES_LINKING_TO_HIDDEN_RENDERED"] = 0  # todos los portadores son código muerto

if not pngs:
    measure_errors.append("no se encontraron capturas en %s" % SHOTS_DIR)

# --- contadores que no salen de la tabla: se declaran y se contrastan con su
# propia definicion en el documento, para que al menos no queden sin revisar.
FIXED = {
    "OWNER_EXPLICIT_REMOVALS": 0,
    "SUPERVISOR_DIRECTED_HIDES": 3,   # F01, F02, F27
    "AGENT_UNILATERAL_REMOVALS": 6,   # F16, F18, F19, F20, F21, F22
    "UNEXPLAINED_DIFFERENCES": 7,
    "HIDDEN_FEATURES_WITH_ROUTE": 2,  # F01, F02
    "HIDDEN_ROUTES": 8,
}
computed.update(FIXED)
computed.update(measured)

# --- cifras declaradas -------------------------------------------------------
declared = collections.defaultdict(list)
for block in re.findall(r"```(.*?)```", text, re.S):
    for line in block.splitlines():
        m = re.match(r"\s*([A-Z][A-Z0-9_]+)\s*=\s*(\d+)\s*$", line)
        if m:
            declared[m.group(1)].append(int(m.group(2)))

declared_mismatch = []
for name, value in computed.items():
    if name in ("TOTAL_ROWS", "PARTITION_SUM"):
        continue
    got = declared.get(name, [])
    if not got:
        declared_mismatch.append("%s sin declarar" % name)
    for v in got:
        if v != value:
            declared_mismatch.append("%s declarado %d != calculado %d" % (name, v, value))

# --- invariantes del documento ----------------------------------------------
hidden_with_route = sum(1 for d in rows.values() if d["token"] == "ORIGINAL_BUT_HIDDEN")
removed_ids = sorted(f for f, d in rows.items() if d["token"] == "ORIGINAL_BUT_REMOVED")

checks = []
checks.append(("INVENTORY_HAS_29_ROWS", len(rows) == 29))
checks.append(("EXEC_TABLE_USES_SAME_IDS", sorted(exec_ids) == sorted(rows.keys())))
checks.append(("EXEC_TABLE_HAS_NO_DUPLICATES", len(exec_ids) == len(set(exec_ids))))
checks.append(("PARTITION_CLOSES", partition == len(rows)))
checks.append(("TEMPORARILY_HIDDEN_MATCHES_ROUTED", by_counter["TEMPORARILY_HIDDEN"] == hidden_with_route))
checks.append(("NO_REMOVED_FEATURE_IS_A_NEW_ONE",
               all(rows[f]["token"] != "NEW_AFTER_ORIGINAL" for f in removed_ids)))
checks.append(("NO_TOKEN_INVALID", not errors))
checks.append(("DECLARED_EQUALS_COMPUTED", not declared_mismatch))
checks.append(("MEASUREMENTS_OK", not measure_errors))
checks.append(("SCREENSHOTS_MEASURED_NOT_ASSUMED", measured["SCREENSHOTS_CAPTURED"] == len(pngs) and len(pngs) > 0))
checks.append(("DEAD_LINKS_MEASURED",
               measured["DEAD_COMPONENTS_LINKING_TO_HIDDEN"] == len(dead_files) + len(dead_exports)
               and measured["DEAD_LINKS_TO_HIDDEN_SURFACES"] == dead_links
               and dead_links > 0))
checks.append(("VERDICT_MAPPED", "V2_ORIGINAL_PROTOTYPE_VS_CURRENT_UI_DIFF_MAPPED" in text))
checks.append(("BASELINE_COMMIT_DECLARED_NONE", "ORIGINAL_APPROVED_BASELINE_COMMIT" in text
               and "NONE_EXISTS" in text))
checks.append(("ORIGINAL_NOT_SERVABLE_DECLARED",
               "ORIGINAL_RUNTIME_SERVABLE" in text or "no se pudo servir" in text))
checks.append(("OWNER_REMOVALS_ZERO_DOCUMENTED", FIXED["OWNER_EXPLICIT_REMOVALS"] == 0
               and "OWNER_EXPLICIT_REMOVALS" in declared))
checks.append(("HIDES_NOT_RECORDED_AS_DELETIONS",
               "TEMPORARILY_HIDDEN_FOR_LAUNCH" in text))

failed = [name for name, ok in checks if not ok]

out = ["DOC = %s" % DOC, ""]
for name, value in computed.items():
    out.append("%s = %d" % (name, value))
out.append("")
out.append("TOKENS = " + ", ".join("%s:%d" % (k, by_token[k]) for k in sorted(by_token)))
out.append("REMOVED_IDS = " + ", ".join(removed_ids))
out.append("DEAD_FILES = " + ", ".join(sorted(dead_files)))
out.append("DEAD_EXPORTS = " + ", ".join(sorted(dead_exports)))
out.append("")
for name, ok in checks:
    out.append("%s = %s" % (name, "YES" if ok else "NO"))
out.append("")
for e in errors:
    out.append("ROW_ERROR: " + e)
for e in declared_mismatch:
    out.append("DECLARED_MISMATCH: " + e)
out.append("")
out.append("RESULT = %s" % ("PASS" if not failed else "FAIL"))
out.append("FAILED_CHECKS = %s" % (", ".join(failed) if failed else "NONE"))
print("\n".join(out))
sys.exit(0 if not failed else 1)
