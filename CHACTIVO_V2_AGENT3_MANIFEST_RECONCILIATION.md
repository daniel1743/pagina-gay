# Reconciliación de manifiestos canónicos · Agent 3

**Checkpoint:** `CHACTIVO_V2_AGENT3_OWNER_VISUAL_REVIEW_HOLD`
**Fecha:** 2026-10-25 · **Estado:** reconciliación cerrada · **Esperando revisión visual del owner**

---

## Veredicto

**`DIGEST_DEFINITION_DIFFERENT_CANONICAL_STILL_MATCHES`**

El canónico **no** ha cambiado. El valor `3b1eb340…` no es un digest del canónico distinto: es el mismo conjunto de 351 archivos, con las mismas huellas, **ordenado por la columna del hash en vez de por la ruta**.

No hay mismatch canónico. No se activa la parada.

---

## 1. La definición autoritativa (sin redefinirla)

`SOURCE_351_MANIFEST_SHA256` se calcula así, y sólo así:

1. **Conjunto de archivos:** todos los de `v2-integration/approved`, excluyendo `node_modules/`, `.output/` y `.wrangler/` → **351**.
2. **Serialización:** una línea por archivo, `<sha256-del-archivo>  <ruta-relativa-con-/ >\n` (dos espacios, salto de línea final).
3. **Orden:** las líneas se ordenan por **ruta relativa**, ascendente.
4. **Hash:** SHA-256 sobre la concatenación de esas 351 líneas.

## 2. Recomposición (tres comprobaciones independientes)

| Comprobación | Resultado |
|---|---|
| Recomponer desde los 351 archivos del canónico | `dc610821194b09e1754f921f27794e03ced6ffb1a4438e85e360b88ac0154b23` |
| `sha256sum` del propio archivo de manifiesto `chactivo-v2-backup-20261025/CANONICAL_SOURCE_2026-10-25.sha256` (351 líneas) | `dc610821194b09e1754f921f27794e03ced6ffb1a4438e85e360b88ac0154b23` |
| Conteos del árbol | `SOURCE_FILES = 351`, `ALL_FILES = 38321`, `FULL_TREE_DIGEST = 9d73fb29…` |

El manifiesto guardado **hashea exactamente al valor autoritativo**: no hay deriva, ni un byte cambiado en los 351 archivos fuente.

## 3. Cómo se calculó `3b1eb340…`

Reproducido exactamente:

```
sorted_by_sha = 3b1eb34006a3c8a995abc7acb6365475f9d92a4c047ad84200ce0d0ce502aec3
```

Es decir: **las mismas 351 líneas, con el mismo formato y el mismo SHA-256, pero ordenadas lexicográficamente por la línea completa** — y como cada línea empieza por el hash, el orden efectivo es por hash, no por ruta.

Es el error clásico de esta forma:

```bash
# LO QUE PRODUCE 3b1eb340…
find … -type f -exec sha256sum {} + | sort | sha256sum
#                                  ^ sort ordena por hash (va primero en la línea)

# LO CORRECTO — dc610821…
find … -type f -exec sha256sum {} + | sort -k2 | sha256sum
# o, mejor, ordenar las rutas antes de calcular
```

### Variantes descartadas (misma medición, para descartar coincidencias)

Ninguna de estas produce `3b1eb340…`:

| Variante | Resultado |
|---|---|
| `<sha> <ruta>\n` (un espacio) | `3c93964e…` |
| `<ruta>  <sha>\n` | `06a4207e…` |
| Rutas con `\` | `d9d3c8e1…` |
| Sólo bytes, sin rutas | `8a2d4d44…` |
| Sin salto final / CRLF | `ec1ea9de…` / `4477f51b…` |
| Rutas absolutas / con `./` / con `approved/` | `70a7c97f…` / `20045eba…` / `e777c883…` |
| Sólo rutas | `309607df…` |
| `rel\0sha\0` sobre los 351 (estilo `canonical-check02`) | `5c3f7e92…` |
| `rel\0sha\0` sobre todo el árbol (lo que da 9d73fb29) | `9d73fb29…` coincide con `FULL_TREE_DIGEST` |

## 4. Conclusión operativa

El valor reportado por Agent 3 **describe el árbol correcto**: para reproducirlo exactamente hubo que usar las huellas reales de los 351 archivos del canónico. Lo único distinto es el criterio de orden. Por tanto:

- **Contenido del canónico:** idéntico al manifiesto autoritativo.
- **Digest de Agent 3:** correcto en los datos, mal etiquetado como `SOURCE_351_MANIFEST_SHA256`.
- **Acción:** desde ahora, cualquier digest que se reporte como `SOURCE_351_MANIFEST_SHA256` debe usar `sort -k2` (o ordenar rutas antes de hashear). Un `sort` a secas sobre la salida de `sha256sum` produce otro número y no es el mismo manifiesto.

## 5. Estado del resto

- `localhost` sigue en `http://127.0.0.1:4173/__review` → **HTTP 200**, sin tocarlo.
- No se ha modificado el canónico, no se ha integrado nada en `approved/`, no hay
  commits, pushes ni deploys. La preservación aprobada vive fuera del canónico:
  `v2-integration/preserved/agent3-social-onboarding-20261025/`.
- Evidencia técnica final aceptada: **242 pruebas** (22 archivos), `tsgo --noEmit`
  `EXIT:0`, 0 errores de consola, 0 fallos de red, 0 desbordes.
- Veredicto visual del owner: **`APPROVED_CONTINUE`** (`toast_fix: ACCEPTED`,
  `further_visual_changes: FORBIDDEN`).

---

## 6. Re-verificación en el checkpoint final

`CHACTIVO_V2_AGENT3_SOCIAL_ONBOARDING_FINAL_PRESERVATION` · `2026-10-25T16:22Z`

| Comprobación | Resultado |
|---|---|
| `SOURCE_351_MANIFEST_SHA256` recalculado | `dc610821194b09e1754f921f27794e03ced6ffb1a4438e85e360b88ac0154b23` — **coincide** con el valor autoritativo |
| Archivos fuente | **351** (excluye `node_modules/`, `.output/`, `.wrangler/`) |
| Archivos totales del árbol | **38321** |
| mtime más reciente del código fuente | `2026-10-22T19:45:35.908Z` — nada tocado hoy |
| Conclusión | Canónico **intacto**; definición de digest respetada (orden por ruta, `sort -k2`) |

**Integridad cerrada.** No se avanza sólo porque las pruebas automáticas pasen: la
aprobación visual del owner es la que habilita la preservación.
