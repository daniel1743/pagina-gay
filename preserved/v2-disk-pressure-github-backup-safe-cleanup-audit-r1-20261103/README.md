# V2_DISK_PRESSURE_GITHUB_BACKUP_AND_SAFE_CLEANUP_AUDIT_R1

**Fecha:** 2026-11-03 (America/Santiago)  
**Modo:** `BACKUP_FIRST_100 / STRICT READ_ONLY`  
**Estado:** `PARTIAL / NAMED_DISK_PROTECTION_GAPS`

## Resultado ejecutivo

- C: tiene **510.65 GB** totales, **505.99 GB** usados y **4.66 GB** libres.
- El consumidor dominante medido es `C:\Users\Lenovo\AppData\Local\Temp`: **17.17 GB lógicos / 177.366 archivos accesibles**.
- En Chactivo, `v2-integration` mide **1.19 GB**; `approved` mide **466.34 MB** y `.magic-reference-codex-r1` **535.06 MB**.
- El worktree `chactivo-clean-build-4634076a` mide **187.30 MB**, está limpio y su commit está contenido en `origin/integrar-cambios`.
- No se borró nada. No hubo `git clean`, reset, gc, worktree remove, commit, push, deploy ni mutación QA/Production.

## Limitación importante

Los recorridos completos de algunos árboles de sesión superaron el timeout operativo. Las cifras marcadas como `UNKNOWN` no se sustituyen por estimaciones. Las cifras de Temp, Chactivo, V2 y los worktrees que sí aparecen en los documentos adjuntos son mediciones read-only cerradas.

## Decisión de protección

El source canónico, los cambios de hoy, `preserved/` y los worktrees dirty se mantienen. El push no se ejecuta porque el conjunto local contiene secretos ignorados y una cantidad grande de artefactos no clasificados. Primero debe hacerse un backup selectivo, con exclusiones, secret scan PASS y verificación remota.

