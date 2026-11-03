# R2_4 — Runtime debts

| Ruta | Resultado | Clasificación |
|---|---|---|
| get_or_create_direct_conversation / respond accept | 42702 conversation_id ambiguo | REPRODUCED_BLOCKER |
| send_private_message | 42702 client_id ambiguo | REPRODUCED_BLOCKER |
| respond decline | 23514 rejected viola CHECK | REPRODUCED_BLOCKER |

Reproducido en PostgreSQL 17.11 aislado; fixtures ROLLBACK; producción 0 mutaciones. No se generó SQL de fix.
