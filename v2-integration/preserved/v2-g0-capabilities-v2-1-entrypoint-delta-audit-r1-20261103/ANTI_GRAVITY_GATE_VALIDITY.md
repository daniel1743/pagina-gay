# Anti Gravity gate validity

## V2.1 entrypoint isolation repair

`V2_V2_1_ENTRYPOINT_ISOLATION_REGRESSION_REPAIR_R1 = REOPEN_REQUIRED`.

The gate remains valid for the narrow claim that direct private/request routes render `HiddenSurface` and fail closed. It is not valid for the broader claim that V2.1 entrypoints are isolated from the Principal MVP surface, because `ChatShell` still exposes both tabs. The preserved route and deep-link tests do not cover tab navigation rendered by `/chat/salas`.

## Nonfunctional control cleanup

`V2_LAUNCH_NONFUNCTIONAL_CONTROL_CLEANUP_REGRESSION_REPAIR_R1 = REOPEN_REQUIRED`.

The gate's profile/People cleanup claims are supported for the listed controls, but its MVP cleanup closure is not sufficient for the live chat tabs: Private and Requests are visible controls whose destinations are not certified. This is a current MVP surface omission, not a resurrection of superseded Bun or Principal500 blockers.

## Writer awareness

Current source snapshot: `2026-11-03T16:31:06Z`.

`ACTIVE_WRITER_DETECTED = YES / UNRESOLVED` based on the preserved G0 reconciliation's explicit `writer_active_during_gate=true`, `ANTI_GRAVITY_WRITER=NOT_DECLARED`, and a named nonfunctional-control cleanup write. This audit does not infer authorship from timestamps alone and does not block analysis on attribution.

