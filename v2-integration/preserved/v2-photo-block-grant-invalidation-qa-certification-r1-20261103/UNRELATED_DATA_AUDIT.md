# UNRELATED DATA AUDIT — datos reales y ajenos

```
run: 20261103162900
método: snapshot completo por tabla (filas ajenas al set sintético),
        ordenado y hasheado; comparación antes/después del cleanup.
```

## 1. Resultado

| Tabla | Antes | Después | Hash idéntico | IDs añadidos | IDs eliminados |
|---|---:|---:|---|---|---|
| `profiles` | 36 | 36 | **sí** | — | — |
| `profile_photo_versions` | 66 | 66 | **sí** | — | — |
| `photo_reveal_requests` | 28 | 28 | **sí** | — | — |
| `photo_reveal_events` | 125 | 125 | **sí** | — | — |
| `blocks` | 0 | 0 | **sí** | — | — |
| `onboarding_policy_receipts` | 32 | 32 | **sí** | — | — |
| `onboarding_completions` | 30 | 30 | **sí** | — | — |
| `notifications` | 23 | 23 | **sí** | — | — |

Totales de control (incluyen todo, también lo sintético ya borrado):

| Tabla | Antes | Después |
|---|---:|---:|
| `profiles` | 36 | 36 |
| `profile_photo_versions` | 66 | 66 |
| `photo_reveal_requests` | 28 | 28 |
| `photo_reveal_events` | 125 | 125 |
| `blocks` | 0 | 0 |
| `private_requests` | 36 | 36 |
| `notifications` | 23 | 23 |
| `reports` | 2 | 2 |
| `onboarding_policy_receipts` | 32 | 32 |
| `onboarding_completions` | 30 | 30 |

## 2. Storage

Listado de primer nivel de ambos buckets, antes y después: idéntico.

```
profile-original: ["f4375d1c-778f-4c24-907c-3991678847cb"]
profile-blurred:  ["f4375d1c-778f-4c24-907c-3991678847cb"]
```

Ese prefijo es de un fixture previo, no de este gate. La carpeta sintética de A
(`a9683bed-…`) no aparece al final.

## 3. Veredicto

```
REAL_USER_DATA_CHANGED      = NO
UNRELATED_PROFILES_CHANGED  = 0
UNRELATED_PHOTO_ROWS_CHANGED = 0
UNRELATED_STORAGE_OBJECTS_CHANGED = 0
UNRELATED_DATA_CHANGED      = NO
```

## 4. Actividad externa concurrente observada (transparencia)

QA es un entorno compartido. En dos pasadas intermedias (16:24:45 y 16:26:54)
la auditoría detectó un perfil y una versión **ajenos** que aparecieron y
desaparecieron durante la ventana:

```
perfil   ef99b2ca-52e7-403c-9dc1-d7c8644cc084
versión  989f1dad-45f5-4440-ac86-2872bd1e4845
```

No son de este harness: no están entre los IDs sintéticos, no se crearon con
las credenciales de este gate, y las filas sintéticas propias quedaron a 0 en
todas las pasadas. En la pasada 16:24:45 aparecieron durante el run; en la
16:26:54 ya estaban en el baseline y desaparecieron durante el run. En el run
canónico 16:29:00 QA estaba estable y la comparación es idéntica.

Se reporta para que la variación no se atribuya a este gate ni se confunda con
una fuga de fixtures.
