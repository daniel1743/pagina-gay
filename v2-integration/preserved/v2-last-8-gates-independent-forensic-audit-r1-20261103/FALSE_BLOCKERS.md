# False blockers and misleading signals

- The G0 statement that Principal is operationally `CERTIFIED` does not contradict CIAN's `Principal500/OPIN PARTIAL`; they cover different gates and datasets.
- “Bun absent from PATH” is false in this audit shell: Bun 1.3.3 resolves. The test command/environment still needs repair, but PATH absence is not the reason.
- The existence of an E2E runner is not itself a blocker. The real issue is that its existence does not prove full transverse route/API/data coverage.
- One quarantined unsupported OPIN row in the full 1,183-row corpus does not block the Principal-only 500-row MVP import; it does block a claim of full-corpus import completeness.
- Nine legacy non-public rooms do not require destructive deletion. M01's fail-closed `is_public=false` treatment can preserve them pending an explicit product decision.
- “0 tracked” is not automatically a freeze failure. It becomes a real blocker here because backup, writer control, and test/capability stability are also unconfirmed.
- A candidate-only copy diff is not a source regression. It is simply insufficient evidence to declare the source fixed.

