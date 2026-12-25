# PRODUCTION GUARDS — Photo Worker

Gate: `V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1`
Estado global: **PREPARADO, NO CERTIFICADO**. Nada desplegado. Cada guard queda `UNVERIFIED_UNTIL_WINDOW` hasta que exista host y ventana autorizada.

## Checklist

| # | Guard | Como se verifica (futuro) | Esperado | Estado hoy |
|---:|---|---|---|---|
| 1 | Ref de Produccion correcto | `env-verify.sh` valida URL exacta y `ref=uvggszuvxdrdbaaedqyr` en anon y service | `ENV_VERIFY=PASS`; `projectRef` correcto en `worker.ready` | `UNVERIFIED` |
| 2 | Ref de QA ausente | `env-verify.sh:31-33` aborta si existe una asignacion activa de `QA_ALLOWED_REF`; `grep -cE '^[[:space:]]*QA_ALLOWED_REF=' "$ENV_FILE"` = 0 (sin imprimir valores) | Cero asignaciones activas; los comentarios no cuentan | `UNVERIFIED` |
| 3 | `service_role` solo en servidor | Env file `0640 root:chactivo-photo`; no en git, argv, URL ni build cliente; solo el proceso lo lee | `stat -c '%U:%G %a'` = `root:chactivo-photo 640` | `UNVERIFIED` |
| 4 | Sin secreto en repositorio | `git status` del paquete no incluye env real; el ejemplo solo tiene nombres y valores vacios; secret scan con 0 hallazgos | Sin archivo de secretos versionado | `PARCIAL`: ejemplo sin valores verificado; repositorio completo `NOT_VERIFIED` |
| 5 | Worker no corriendo dos veces | `systemctl is-active` + `pgrep -af 'tools/photo-worker/worker.ts'` en el host | Una unidad activa y un proceso | `UNVERIFIED` |
| 6 | Una sola instancia activa | No escalar horizontalmente; el paquete recomienda un proceso por entorno. El segundo recibe `PHOTO_VERSION_CHANGED` pero duplica trabajo | `pgrep` = 1; sin segunda unidad/host | `UNVERIFIED` |
| 7 | Buckets correctos | `env-verify`/verifier V02; worker usa `profile-original` y `profile-blurred` (`worker.ts:137`) | Ambos buckets existen y son los del nucleo | `UNVERIFIED` |
| 8 | `profile-original` privado | Smoke §4: dueño, anonimo y tercero reciben 400/403 en lectura directa | Ningun cliente lee directo | `UNVERIFIED` |
| 9 | `profile-blurred` privado | Misma prueba sobre el bucket blur; solo service role firma/lee | Ningun cliente lee directo | `UNVERIFIED` |
| 10 | `worker.ready` observado | `ready-check.sh` exige unidad activa + linea reciente + `"target":"production"` | `READY_SIGNAL=PASS` | `UNVERIFIED` |

## Verificaciones que no se pueden hacer antes de desplegar

- No se puede confirmar `worker.ready` sin proceso real.
- No se pueden confirmar permisos efectivos de Storage sin el nucleo de foto aplicado.
- No se puede confirmar una sola instancia sin host.
- No se puede confirmar que no hay secreto filtrado sin ejecutar el escaner sobre el release real.

**No se marca ningun guard como PASS por existir el script.** Un script preparado no es evidencia de ejecucion.

## Guard QA hardcodeado — estado tras el patch

| Momento | Evidencia | Resultado |
|---|---|---|
| Fuente actual (patch NO aplicado) | `worker.ts:22,99-101` | Guard QA presente: rechaza Produccion. Bloqueo B2. |
| Tras `apply-patch.sh` | diff lineas 17-18, 26-32; `apply-patch.sh:31-35` | Guard eliminado; validacion contra `resolution.projectRef`. |
| Residual compartido | `runtime-environment.ts:37,52-56,122-124` | Data QA, no guard del worker; exige `RUNTIME_TARGET=qa` + `QA_ALLOWED_REF` y el env de Produccion prohibe ambos. |

Conclusion: el unico guard QA del worker desaparece con el patch. La data QA del resolvedor compartido no se modifica en este gate y no se activa con el env de Produccion.

## Checklist de ventana (orden)

1. Núcleo de foto aplicado + `VERIFIER_READ_ONLY.sql` V01..V08 PASS.
2. Env file con 3 valores, `QA_ALLOWED_REF` ausente, permisos correctos.
3. `precheck.sh` PASS (antes del patch).
4. `install.sh` PASS; worker no iniciado.
5. `apply-patch.sh` PASS; guard QA ausente.
6. `systemctl start`; `ready-check.sh` PASS con `target=production`.
7. `health-check.sh` UP; `backlog-check.sh` OK.
8. `pgrep` confirma un solo proceso.
9. Smoke con actor desechable; buckets privados; limpieza completa.
10. Registrar salidas y SHAs; no marcar `PRODUCTION_VERIFIED` sin verificador post-apply guardado.
