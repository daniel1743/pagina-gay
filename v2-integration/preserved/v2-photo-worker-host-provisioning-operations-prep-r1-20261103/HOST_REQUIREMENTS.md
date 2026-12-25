# HOST REQUIREMENTS — Photo Worker (Producción)

```
gate:  V2_PHOTO_WORKER_HOST_PROVISIONING_AND_OPERATIONS_PREP_R1
modo:  documentación candidate. Nada ejecutado en host.
base:  V2_PHOTO_WORKER_PRODUCTION_HOST_READINESS_R1 (HOST_REQUIREMENTS.md)
```

Los valores marcados **MEDIDO** salen de una prueba local con `sharp` en el
árbol `approved/` de este workspace. Los marcados **CONTRATO** vienen del
paquete previo. Los marcados **RECOMENDADO** son inferencias operativas a partir
de ambos; no se presentan como certificados.

## 1. Tabla de requisitos

| Campo | Valor | Clase | Evidencia |
|---|---|---|---|
| OS | Linux con systemd y cgroup v2 (≥ 240; objetivo Debian 12 / Ubuntu 22.04+) | REQUIRED | `precheck.sh` exige Linux; la unidad usa `ProtectSystem=strict`, `ReadOnlyPaths`, `MemoryMax`, `RestrictAddressFamilies`. No hay comprobación de versión de systemd en los scripts; `systemd-analyze verify` en el host es el gate real. |
| ARCH | `x86_64` o `aarch64` | REQUIRED | Añadido a este gate: el preflight ahora comprueba `uname -m`. Antes era sólo documental. `sharp` debe cargar su binario nativo (`@img/sharp-linux-x64` / `-arm64`). |
| CPU | 1 vCPU mínimo; 2 vCPU recomendado | RECOMENDADO | Un proceso, una transformación a la vez. La medición usó una sola imagen. 2 vCPU reduce latencia del bucle de sondeo bajo carga. |
| RAM | Techo de unidad: 1 GB. Mínimo del host: 2 GB. Recomendado: 2 GB. | RECOMENDADO | `MemoryMax=1G` es **techo** (CONTRATO). MEDIDO: pico de RSS 304 MB procesando un JPEG sintético de 8000×5000 (40 MP), blur `blur-v1`, salida 1052 B; RSS final 63 MB. 40 MP es la **cota dura del motor**: `worker.ts` crea sharp con `limitInputPixels: 40_000_000`, así que ninguna imagen puede superarla; `photo_rules.maxPixels` (BD) sólo puede ser igual o menor. 1 GB de host total deja poco margen para kernel + journald + el propio worker con techo de 1 GB; 2 GB cubre el peor caso medido con holgura. |
| DISK | ≥ 1 GB libres; recomendado 2 GB | RECOMENDADO | MEDIDO: `approved/` sin `node_modules` = 72 MB; `tools/photo-worker` (con `sharp`) = 21 MB; total release ≈ 93 MB. Añadir journald persistente acotado (ver §4) y margen de updates. No hay artefactos grandes: el worker no persiste fotos en disco. |
| BUN | `1.3.x`, binario exacto `/usr/local/bin/bun` | REQUIRED | CONTRATO (`precheck.sh`, unidad). El worker corre `.ts` directamente; **no es Node.js**. |
| sharp / libvips | `sharp` 0.35.5 con libvips 8.18.7, binario para ARCH | REQUIRED | MEDIDO en local (misma combinación que el lockfile). La unidad ejecuta como usuario sin home escribible: `sharp` no debe necesitar descargar binarios en runtime. |
| NETWORK | Salida DNS + HTTPS 443 a `uvggszuvxdrdbaaedqyr.supabase.co`. Sin puerto entrante. | REQUIRED | CONTRATO. `RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6`; el worker sólo es cliente. |
| TLS | Bundle de CAs del sistema (`/etc/ssl/certs`) | REQUIRED | Bun valida el certificado del endpoint Supabase con las CAs del host. Sin bundle actualizado, el worker falla cerrado con error de red. |
| TIMEZONE | `TZ=UTC` | REQUIRED (NEW) | La unidad fija `Environment=TZ=UTC`. Coherencia con timestamps de journald y con `created_at`/`expires_at` del servidor. |
| SERVICE USER | `chactivo-photo` (system, sin login, home `/opt/chactivo`) | REQUIRED | CONTRATO (`install.sh`). La unidad corre como ese usuario/grupo. |
| WORKDIR | `/opt/chactivo/release/approved` | REQUIRED | CONTRATO. Sólo lectura para el servicio. |
| LOG DIR | No existe directorio de logs en disco | REQUIRED (NEW) | journald-only. Ver `DIRECTORY_CONTRACT.md` §4. |
| PRIVILEGIOS DE INSTALACIÓN | root/sudo en la ventana; ningún privilegio en runtime | REQUIRED | CONTRATO. La unidad no usa `+` ni capabilities. |
| PERSISTENCIA | unidad `enable`ada; journald persistente opcional | RECOMENDADO | CONTRATO. Ver §4 para la cota de journald. |

## 2. Evidencia de la medición de memoria

Prueba local, no en host de Production:

```json
{"sharp":"0.35.5","vips":"8.18.7","pixels":40000000,
 "srcBytes":235018,"outBytes":1052,
 "encodeMs":578,"blurMs":182,
 "peakRssMB":304,"endRssMB":63}
```

Lectura:

- una sola transformación de 40 MP pico 304 MB, muy por debajo de `MemoryMax=1G`;
- el proceso libera memoria entre trabajos (63 MB en reposo tras el trabajo);
- 40 MP no es arbitrario: es la **cota dura del motor**
  (`limitInputPixels: 40_000_000` en `worker.ts`). El máximo por regla de negocio
  (`photo_rules.maxPixels`) sólo puede ser menor, así que 304 MB es el peor caso
  de memoria medido para una sola imagen.

Consecuencia: **no se sobredimensiona**. Un host de 2 GB cubre el peor caso
medido con el techo de unidad en 1 GB. Un host de 1 GB total es posible pero
deja el margen del sistema muy justo; no se certifica como mínimo.

## 3. Red, detalle

| Dirección | Puerto | Uso |
|---|---|---|
| Salida | 443/TCP | PostgREST + Storage + Auth de `uvggszuvxdrdbaaedqyr.supabase.co` |
| Salida | 53/UDP (o el resolver del host) | DNS |
| Entrada | — | ninguno; el worker no escucha |

- No requiere IP pública ni DNS propio.
- No requiere proxy. Si el host lo exige, debe configurarse a nivel de sistema;
  la unidad no define `HTTP_PROXY`.
- El preflight manual comprueba DNS. En `ExecStartPre` se omite (`--no-network`)
  para no acoplar el reinicio automático a un fallo transitorio de resolución.

## 4. journald

- La unidad escribe a journal (`SyslogIdentifier=chactivo-photo-worker`).
- Persistent journal es **opcional** en el contrato previo. Si se habilita,
  acotar para no consumir el disco recomendado:

```ini
# /etc/systemd/journald.conf.d/chactivo-photo.conf  (candidate, no aplicado)
[Journal]
Storage=persistent
SystemMaxUse=500M
SystemMaxFileSize=50M
```

- Sin esta cota, journald puede crecer sin límite y consumir el disco.

## 5. Lo que el host NO necesita

- Docker, Kubernetes, contenedor o proveedor concreto.
- Node.js.
- Base de datos local, Redis, cola propia.
- Puerto público, balanceador, IP fija.
- Directorio de logs propio.
- Home escribible para `chactivo-photo` (`HOME=/tmp`, `PrivateTmp`).

## 6. Bloqueo actual

```
HOST_ASSIGNED  = NO
HOST_CONTACTED = NO
```

Sin host asignado no se puede verificar `systemd-analyze verify`, ni la carga de
`sharp`, ni el arranque real. Todo queda candidate.
