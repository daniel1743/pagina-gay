# PHOTO WORKER · PRODUCTION DEPLOYMENT STRATEGY

**Gate:** `V2_PHOTO_PRODUCTION_PROMOTION_PREFLIGHT_R1`
**Estado de este documento:** estrategia preparada. **NO desplegada.**
**Producción:** `uvggszuvxdrdbaaedqyr` — no tocada.

---

## 0 · Por qué el worker es P0

Sin worker, `photo_activate` deja la versión en `processing` y nadie la mueve:
`photo_set_derivative` (service role) es la **única** puerta a `ready`. No hay
degradación elegante: la foto nunca aparece. Por eso el despliegue y la
supervisión del worker son P0, no V2.1.

El worker **no** es el único P0. La promoción completa sigue bloqueada por el
sustrato auth/onboarding (ver `PROMOTION_MANIFEST.json` → B1/B2).

---

## 1 · Precondición de código: parche obligatorio

`WORKER_PRODUCTION_PATCH.diff` elimina el bloqueo por ref de QA:

```ts
// ANTES — rechaza Producción siempre
if (payload.ref !== QA_ALLOWED_REF) throw ...

// DESPUÉS — exige el ref del entorno RESUELTO
if (payload.ref !== resolution.projectRef) throw ...
```

`resolution` ya lo produce `resolveRuntimeEnvironment` con las reglas del
manifiesto: ausencia de `RUNTIME_TARGET` = `production`; `qa` exige
`RUNTIME_TARGET=qa` + `QA_ALLOWED_REF`; URL y clave anon deben ser exactamente
del ref resuelto. El parche **no** crea una puerta nueva: conecta la validación
de la clave de servicio a la resolución que ya existía.

Verificación sin aplicar:

```bash
cd v2-integration/approved
git apply --check ../preserved/v2-photo-production-promotion-preflight-r1-20261102/WORKER_PRODUCTION_PATCH.diff
```

Aplicación (sólo en la ventana autorizada):

```bash
cd v2-integration/approved
git apply ../preserved/v2-photo-production-promotion-preflight-r1-20261102/WORKER_PRODUCTION_PATCH.diff
```

El parche vive fuera de `src/contracts` y no cambia semántica de contrato.
`SHARED_APPROVED_SRC_CHANGED = NO` en este gate: el parche queda **sin aplicar**.

---

## 2 · Contrato de entorno

El proceso lee (primer nombre encontrado):

| Variable | Obligatoria | Producción | Notas |
|---|---|---|---|
| `VITE_SUPABASE_URL` o `SUPABASE_URL` | Sí | `https://uvggszuvxdrdbaaedqyr.supabase.co` | Debe coincidir **exactamente** con el manifiesto |
| `VITE_SUPABASE_ANON_KEY` o `SUPABASE_ANON_KEY` | Sí | clave anon de Producción | JWT `role=anon`, `ref=uvgg…`; pública |
| `SUPABASE_SERVICE_ROLE_KEY` | Sí | clave service role de Producción | **SECRETO DE SERVIDOR**. `role=service_role`, `ref=uvgg…` |
| `RUNTIME_TARGET` | No | ausente o `production` | Ausencia = producción. `qa` requiere las dos llaves |
| `QA_ALLOWED_REF` | No | **ausente** | Sólo QA; con target producción se ignora, pero no debe existir |

Reglas fail-closed ya implementadas:

- target desconocido (`QA`, `qa `, `prod`) → `unknown_target`, no cae a producción;
- URL distinta de la del manifiesto → `url_mismatch`;
- clave anon con otro `ref` → `key_ref_mismatch`;
- clave de servicio con `role != service_role` o `ref` distinto del resuelto → rechazo;
- nada de esto se registra en logs; sólo `projectRef` y `target`.

**Nunca** pasar la clave por argumento de línea de comandos, URL, variable de
build del cliente ni fichero world-readable.

---

## 3 · Supervisión recomendada (systemd)

Un solo proceso activo por entorno. Dos workers son *casi* idempotentes
(`photo_set_derivative` sólo acepta `processing`; el segundo recibe
`PHOTO_VERSION_CHANGED`), pero generan ruido y trabajo duplicado. No se
recomienda escalar horizontalmente en el lanzamiento.

```ini
# /etc/systemd/system/chactivo-photo-worker.service
[Unit]
Description=Chactivo photo derivative worker
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=chactivo-photo
Group=chactivo-photo
WorkingDirectory=/opt/chactivo/release/approved
EnvironmentFile=/etc/chactivo/photo-worker.env
ExecStart=/usr/local/bin/bun tools/photo-worker/worker.ts --interval-ms 2000
Restart=always
RestartSec=5
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadOnlyPaths=/opt/chactivo
RestrictAddressFamilies=AF_INET AF_INET6
MemoryMax=1G
TasksMax=64
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
```

`/etc/chactivo/photo-worker.env`:

```ini
RUNTIME_TARGET=production
VITE_SUPABASE_URL=https://uvggszuvxdrdbaaedqyr.supabase.co
VITE_SUPABASE_ANON_KEY=<anon pública de Producción>
SUPABASE_SERVICE_ROLE_KEY=<service role de Producción>
```

```bash
chown root:chactivo-photo /etc/chactivo/photo-worker.env
chmod 0640 /etc/chactivo/photo-worker.env
```

Alternativas válidas: contenedor con secreto inyectado por el orquestador,
Railway/Fly con variables selladas. En todos los casos: un proceso, reinicio
automático, logs a stdout, secreto sólo en el entorno del proceso.

---

## 4 · Artefacto a desplegar

`tools/photo-worker/worker.ts` importa código de:

```
approved/tools/photo-worker/worker.ts
approved/src/server/photo/derivative/{processor,engine,supabase-io,orphan-scan,maintenance,contract}.ts
approved/src/shared/runtime-environment.ts
```

No se puede copiar sólo `tools/photo-worker`. Opciones:

1. **Release checkout** de `approved/` en `/opt/chactivo/release/approved`
   (recomendado para trazabilidad SHA-256).
2. Bundle con `bun build tools/photo-worker/worker.ts --target=bun --outfile=...`
   (verificar que `sharp` quede como dependencia nativa externa).

Instalación:

```bash
cd /opt/chactivo/release/approved/tools/photo-worker
bun install --frozen-lockfile
```

`sharp` incluye binarios nativos por plataforma; el artefacto debe construirse
para la plataforma del host (linux x64/arm64), no reutilizar `node_modules` de
Windows.

---

## 5 · Orden de promoción

```text
1. Revisar y aprobar este paquete (sin tocar Producción).
2. Aplicar WORKER_PRODUCTION_PATCH.diff en el código de release.
3. Ejecutar suite/typecheck del repo (no requiere Producción).
4. Aplicar PHOTO_CORE_PRODUCTION_CANDIDATE.sql (ventana autorizada).
5. Ejecutar VERIFIER_READ_ONLY.sql → V01..V08 PASS.
6. Instalar artefacto + env + unidad systemd.
7. Arrancar worker; confirmar `worker.ready` con `target=production`.
8. Ejecutar SMOKE_TEST.md con actor desechable.
9. Vigilar `worker.idle` / `worker.drain` y backlog de `processing`.
```

Si el paso 4 se hace antes que el 7, existe una ventana en la que una foto
activada queda en `processing`. En prelanzamiento sin tráfico es aceptable; en
un entorno con usuarios, aplicar SQL y arrancar worker en la misma ventana.

**No** arrancar el worker antes del SQL: consultaría tablas inexistentes cada
2 s y ensuciaría la señal de salud.

---

## 6 · Salud y observabilidad

Eventos JSON en stdout (journald):

| Evento | Significado | Alerta |
|---|---|---|
| `worker.ready` | arranque validado; incluye `projectRef` y `target` | debe aparecer una vez por arranque |
| `worker.idle` | sondeo sin trabajo | esperado cada ~2 s |
| `worker.drain` | lote procesado (`received/activated/failed/retryable/skipped/rejected`) | `failed`/`rejected` sostenidos |
| `worker.refused` | entorno/clave rechazados | **crítico** |
| `worker.fatal` | excepción no recuperable; el proceso sale | **crítico**; systemd reinicia |

Alertas mínimas:

- sin `worker.idle`/`worker.drain` durante >60 s → proceso colgado;
- cualquier `worker.refused` → configuración/credenciales;
- `worker.ready` sin `target=production` → artefacto/entorno equivocado;
- backlog: `profile_photo_versions.state='processing'` con `created_at` antiguo.

Consulta de backlog (lectura, service role en servidor):

```sql
select count(*) as processing,
       count(*) filter (where created_at < now() - interval '15 minutes') as stale
  from public.profile_photo_versions
 where state = 'processing';
```

`stale > 0` no se resuelve solo: el barrido es manual y por perfil
(`--sweep --apply --profile <uuid>`); no hay purga global ni cron en este gate.

---

## 7 · Rollback operativo (con datos de usuarios)

El rollback operativo **no** es `ROLLBACK.sql`.

```text
1. systemctl stop chactivo-photo-worker
2. Revertir el bundle del servidor de aplicación (endpoints /api/photo/*).
3. Devolver las capacidades photo.* a NOT_IMPLEMENTED_YET / available=false.
4. NO borrar buckets, profile_photo_versions ni photo_reveal_events.
5. Las versiones en processing quedan no-listas (fail-closed).
```

`ROLLBACK.sql` es **teardown de esquema pre-lanzamiento**: exige tablas de foto
vacías y buckets vacíos, y aborta si hay datos. No debe ejecutarse con usuarios
reales.

---

## 8 · Riesgos conocidos

| Riesgo | Mitigación |
|---|---|
| Worker caído deja fotos en `processing` | systemd `Restart=always`; alerta por ausencia de logs; fail-closed (nunca `ready` falso) |
| Dos workers duplican trabajo | un solo proceso; el segundo recibe `PHOTO_VERSION_CHANGED` |
| `sharp` nativo incompatible | construir en la plataforma del host; probar `--once` antes de habilitar |
| Clave de servicio en logs | el worker no la imprime; el escáner `secret-scan.ts` debe dar 0 |
| Buckets con límites distintos a `photo_rules` | verifier V02; si el owner cambia un límite, actualizar ambos a la vez |
| Worker correcto pero UX de blur cerrada | bloqueo B1/B2: `is_eligible` ausente → 403 fail-closed |
