# R2_4 — Diseño de contención (PLAN_ONLY)

Captura fresh `01971c420fd848c8b1081e66566b517582736361ad50d7839d4efef9a303b197`. No se genera SQL ejecutable.

1. Reparar `respond_private_request` para `declined`, transiciones estrictas y aceptación atómica.
2. Reparar `get_or_create_direct_conversation`: nueva pareja sólo tras request accepted; no reactivar left_at sin nueva aceptación.
3. Reparar `send_private_message` ON CONFLICT para índice parcial e idempotencia.
4. Ensayar RPC y productores en aislado.
5. Sólo después revocar INSERT/UPDATE/DELETE de anon/authenticated en private_requests y private_messages. Mantener SELECT; conversations/members/receipts ya carecen de grants de escritura cliente.

Rollback restauraría grants/policies y reabriría el bypass; requiere autorización separada. R2_5, R3, profiles/block, author_id/sender_id y frontend quedan fuera.
