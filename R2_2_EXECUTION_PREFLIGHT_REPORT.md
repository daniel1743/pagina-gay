# Chactivo V2 — R2_2 Membership Left-at Privacy Preflight

Owner: Daniel. Encargo `CHACTIVO_V2_R2_2_MEMBERSHIP_LEFT_AT_PRIVACY_PREFLIGHT`. Fecha: **22-10-2026, America/Santiago**. Proyecto: **uvggszuvxdrdbaaedqyr**. Modo: **READ_ONLY_REVIEW_PLUS_ISOLATED_PREFLIGHT**.

## 1. Veredicto

**R2_2_REVIEW_COMPLETE; R2_2_CONTAINMENT_CANDIDATE_READY; READY_FOR_EXPLICIT_R2_2_APPLY_AUTHORIZATION.** Se confirmó el grafo actual, se preparó un delta de cuatro objetos y se comprobó mediante reproducción local, matriz antes/después, controles negativos y rollback exacto. **Producción no se modificó; R2_2 sigue NOT_APPLIED.**

B01 de dos UUID, R2_1 y public.users P0 permanecen intactos. No se emiten R2_2_APPLIED, R2_COMPLETE, PRIVATE_CHAT_READY o PRODUCTION_READY. La QA positiva productiva y el transporte HTTP/Auth/JWT de B01 siguen diferidos; esta fase no los cierra.

## 2. Evidencia fresca y TLS

| Control | Resultado |
| --- | --- |
| Proyecto | Dos GET HTTPS autenticados confirman id/ref uvggszuvxdrdbaaedqyr y host db.uvggszuvxdrdbaaedqyr.supabase.co |
| Captura inicial PostgreSQL | **2026-10-22T23:35:08.555193Z**, 20:35:08.555193 Chile |
| Recheck final PostgreSQL | **2026-10-22T23:45:54.215802Z**, 20:45:54.215802 Chile |
| Transacciones de captura | REPEATABLE READ READ ONLY; current_user/session_user postgres; server_version_num 170006 |
| Hash amplio JSONB::text | **8551ecfa1a87ca1ab72612c94b5d70bccf22793ca69f9efe3aca77b9b176954d**, igual al último postestado users P0 y al recheck final |
| Conteo de cobertura | 19 tablas de cierre FK, 23 funciones, 60 policies; entre ellas las dos firmas y 17 policies de las cuatro tablas raíz |
| Filas de negocio leídas / RPC | **0 / 0**, sólo catálogo; no se leyó auth.users ni contenido de mensajes |
| Concurrencia observada | Sin writer locks sobre las cuatro tablas o DDL activo en los dos sondeos; sin garantía de exclusión universal |

Una consulta suplementaria read-only confirmó hashes de invariantes, retorno/argumentos/strict/leakproof/parallel de ambos helpers y privilegios de schemas. El hash amplio volvió a coincidir; no se sustituyó la captura por una baseline distinta.

El transporte usó el session pooler con libpq **sslmode=verify-full**, CA oficial explícita y hostname verificado. \conninfo registró TLS 1.3 y TLS_AES_256_GCM_SHA384. SHA-256 PEM de CA: `700723581420dd1ac98fd7e9ac529f0ef210eadcaf87fc868a3ad7d114c2f3b7`; DER: `807025ad50d4ed219d2c9c7d299c004f824eb00cf7f65afef607d07b72e6cafa`. pg_stat_ssl del tramo interno se trató sólo como informativo. No se modificó enforcement/trust global ni se expusieron credenciales. Se reutilizaron las fuentes de autenticación ya autorizadas en memoria/entorno de los procesos propios; no se crearon roles, cuentas o sesiones Auth productivas.

## 3. Hallazgo y alcance certificado del candidato

El helper de un UUID conserva el estado legacy: SQL/STABLE/SECURITY DEFINER, owner postgres, search_path public y ACL PUBLIC/postgres/anon/authenticated/service_role. Su definición exacta es `1b0f6afb7d8e078d870e8a6249469807cf9eb566268ebcc54952d0e05ae394da`. No comprueba left_at.

Cambiar sólo ese helper dejó en la prueba local tres accesos para L: conversación como creador, fila de membresía propia y receipt propio. X sin membership pudo leer la conversación que creó y su receipt. El delta de **un helper y tres USING** elimina esas excepciones y conserva los cuatro accesos de activos. El grafo completo y los conjuntos exactos están en R2_2_POLICY_GRAPH.json y R2_2_LEFT_MEMBER_ACCESS_MATRIX.json.

private_messages_member_read y private_messages_own_update heredan el helper corregido sin editar sus definiciones. Se comprobó UPDATE propio tanto con filtro/RETURNING (L: cero filas) como sin WHERE/RETURNING (L: 42501), distinguiendo el filtro SELECT del WITH CHECK de UPDATE. No se certifican DELETE propio, consentimiento, reactivación o protección global de block.

No se identificó un flujo servidor aprobado que requiera mantener archivo para retirados en los callers locales revisados. Las listas ya filtran left_at nulo; archive de la UI es almacenamiento local. No se certifica equivalencia de todo código desplegado o de consumidores externos. La definición actual y los datos de producto son autoridades distintas: una excepción legacy no constituye un entitlement de archivo.

## 4. QA real y límites

| Prueba | Resultado |
| --- | --- |
| Reproducción PostgreSQL 17.11 | 19 tablas, 18 funciones public/auth y 60 policies; **120 comparaciones PASS** |
| Matriz antes + helper-only | **152 comprobaciones PASS**, reproduce fugas y demuestra que el helper solo no basta |
| Matriz después de cuatro cambios | **76 PASS**, L/X sin filas, activos conservan acceso |
| Matriz tras rollback | **76 PASS**, restaura comportamiento previo intencionalmente vulnerable |
| UPDATE ciego suplementario | **10 PASS**, WITH CHECK activo/retirado probado sin dependencia de SELECT |
| Controles negativos | PASS: latch, destino incorrecto con rol owner, drift ajeno y rollback fuera de estado |
| Restauración local | Catálogo completo idéntico; CRLF/prosrc, owner/ACL y OIDs de policies restaurados |
| Fin del entorno | 19 tablas vacías, fixtures sin COMMIT, servidor propio apagado |

**Total de comportamiento: 314 checks.** Los controles negativos y las 120 comparaciones de reproducción son conteos separados. Hubo un apply y un rollback DDL exitosos exclusivamente locales. El ensayo suplementario aplicó y deshizo el mismo delta dentro de la transacción de fixtures, sin COMMIT.

El bootstrap local es superuser sólo para preparar; el owner postgres reproducido es NOSUPERUSER/BYPASSRLS, como producción. Los actores son authenticated/anon sin elevación y RLS activo. SET ROLE/claims SQL no son sesiones HTTP/JWT. No se probó delivery Realtime, revocación de cachés, sesiones móviles o la plataforma Supabase completa. La diferencia de patch 17.11 frente a 17.6 se conserva explícita.

Incidencias del harness, preservadas en logs: un error de comillas Python se corrigió antes de enviar SQL; la comparación inicial detectó REPLICA IDENTITY FULL omitido por el reproducer y se completó exactamente desde fuente; una primera invocación local como bootstrap fue rechazada por la guarda antes de mutar, y el launcher pasó a ROLE postgres. No se cambiaron funciones/policies esperadas para conseguir PASS ni se retiró una guarda. El último caso es un intento local abortado adicional al único apply local exitoso, no un intento productivo.

## 5. SQL de revisión y próxima autorización

| Borrador DRAFT_ONLY | Bytes | SHA-256 |
| --- | --- | --- |
| R2_2_MEMBERSHIP_PRIVACY_PROPOSAL.sql | 37.376 | e49b610ea41e4a956cc506bb50fa4445c28c9ab2c8718676d5c15d9820f71289 |
| R2_2_MEMBERSHIP_PRIVACY_ROLLBACK.sql | 37.369 | 526634c71c1f07feee63d9c9ee0cbca1ca6b948f42d760dc1c45bc4ac9de33b2 |

**Los dos contienen latch incondicional DRAFT_ONLY. No ejecutar en producción ni quitarlo informalmente.** Las variantes locales ensayadas cambian el latch y la vinculación de destino/OIDs/hashes propios de la instancia, conservando delta y lógica de asserts. No se afirma ejecución exitosa del archivo productivo exacto más allá del latch.

Apply comprueba preestado completo y cuatro objetos exactos; rollback comprueba postestado esperado, invariantes ajenas y restauración completa. Hash servidor de invariantes R2_2: `731dd62681d338ab63e7ed33f4bbbfa0a854556498438665b661c34a4326e0c2`. B01 permanece dentro de esas invariantes, sin exclusión. El rollback restauraría acceso retirado y requiere decisión separada después de commit.

Para una ejecución futura se necesita revisar una variante ejecutable con hash propio, autorización explícita de Daniel, confirmación HTTPS de proyecto, captura nueva del mismo alcance, ventana sin cambios concurrentes relevantes y todas las guardas. Un cambio de host/versión/catalogo exige rebind y revisión; no retirar asserts. Después del commit corresponde recaptura independiente. Este packet no autoriza apply ni rollback y no inicia otro dominio.

## 6. Entregables, evidencia y preservación

Se entregan exactamente ocho archivos nuevos: inventario fresco, grafo, matriz, diseño, resultados QA, propuesta, rollback y este preflight. Los drafts históricos y reportes anteriores permanecen intactos.

Evidencia privada: `C:/Users/Lenovo/AppData/Local/Temp/chactivo-v2-r2-2-membership-preflight-20261022/`. Conserva SQL/JSON de capturas y suplementos, recibos de proyecto/TLS, fuentes exactas, hashes, cluster local apagado, reproducción, variants/bindings, stdout/stderr/exit codes, fixtures sintéticos, matrices, rollback, controles negativos e incidencias del harness. Los artefactos no contienen contraseñas o claves exportadas; el scan se limita a patrones conocidos.

Preservación: **1958 archivos preexistentes inventariados sin cambio de hash o ubicación**, exactamente los ocho entregables nuevos, sin eliminaciones. No hubo reset/stash, reversión de WIP o limpieza ajena.

Contadores productivos: **GET proyecto=2; capturas SELECT/metadatos=3** (inicial, suplemento y recheck), conexión conninfo=1; filas de negocio=0; DDL/DML/GRANT/REVOKE=0; RPC/fixtures/Auth/cambios de B01/R2_1/users/frontend=0; apply/rollback R2_2=0; deployment/commit/push=0. No se corrieron builds o tests frontend porque no se cambió su fuente.

**Estados finales: R2_2_REVIEW_COMPLETE; R2_2_CONTAINMENT_CANDIDATE_READY; READY_FOR_EXPLICIT_R2_2_APPLY_AUTHORIZATION. Producción sin cambios.**
