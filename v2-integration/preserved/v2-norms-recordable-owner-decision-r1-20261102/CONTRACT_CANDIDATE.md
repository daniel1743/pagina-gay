# CONTRACT CANDIDATE — Normas (NO APLICADO)

> Este documento describe los cambios exactos que deben aplicarse **después**
> de que el owner ejecute `QA_NORMS_RECORDABLE_ONEPASTE.sql` con una versión
> de Normas aprobada y el gate QA mida el recibo vivo. No se aplicó ningún
> cambio de contrato ni de manifiesto en este turno.

## 1. `approved/src/contracts/ports.ts`

Añadir la operación junto a `onboarding.acceptPolicyAge`:

```ts
'onboarding.acceptNorms': Op<M.Mutation & { normsVersion: string }, M.OnboardingState>;
```

`M.Mutation` ya aporta `clientMutationId`. No se modela la versión como campo
del estado: se recibe del servidor en `requirements` igual que policy/age.

## 2. `approved/src/contracts/models.ts`

```ts
stage: 'auth_confirmation' | 'age_policy' | 'norms' | 'photo' | 'processing' | 'complete' | 'blocked';
```

## 3. `approved/src/v2/onboarding-ports.ts`

- `STAGES`: añadir `'norms'`.
- `invoke`: añadir el caso.

```ts
case 'onboarding.acceptNorms': {
  const token = tokenOf();
  if (token === null) return failure('AUTH_REQUIRED');
  const values = input as { normsVersion?: unknown; clientMutationId?: unknown } | undefined;
  if (typeof values?.normsVersion !== 'string' || values.normsVersion.length === 0) {
    return failure('INVALID_INPUT');
  }
  if (typeof values.clientMutationId !== 'string' || values.clientMutationId.trim().length < 8) {
    return failure('INVALID_INPUT');
  }
  const result = await rest.rpc<unknown>(
    'onboarding_accept_norms',
    { p_norms_version: values.normsVersion, p_client_mutation_id: values.clientMutationId },
    token,
    context.signal,
  );
  if (!result.ok) return result;
  const state = mapOnboardingState(result.data);
  return state === null ? failure('NOT_CONFIRMED') : ({ ok: true, data: state } as Result<never>);
}
```

## 4. `approved/src/v2/presentation-rules.ts`

Añadir helpers simétricos a `agePolicyComplete` / `policyVersions`:

```ts
export function normsVersion(state: OnboardingState): string | null {
  const norms = state.requirements.find((r) => r.key === 'norms');
  return norms?.satisfied && norms.requiredVersion ? norms.requiredVersion : null;
}

export function normsComplete(state: OnboardingState): boolean {
  return state.requirements.some((r) => r.key === 'norms' && r.satisfied);
}
```

## 5. `approved/src/routes/incorporacion/index.tsx`

- Retirar la constante `NORMS_RECORDABLE = false`.
- Derivar el permiso de la capacidad, nunca de una constante local:

```ts
const norms = useCapability('onboarding.acceptNorms');
const canAcceptNorms = norms.allowed;
```

- El paso `norms` se marca completo sólo con el requisito del servidor:

```ts
const complete = s.key === 'norms'
  ? normsComplete(state.data)
  : s.key === 'age_policy'
    ? state.data != null && agePolicyComplete(state.data)
    : state.data?.requirements.find((r) => r.key === s.key)?.satisfied;
```

- Añadir el bloque de aceptación cuando `state.stage === 'norms'` (o junto al
  bloque de age_policy, reutilizando `normsVersion(state)`), con
  `OperationalButton operation="onboarding.acceptNorms"` y `useMutation`.
  La casilla sigue deshabilitada mientras la capacidad no esté certificada.
- El copy de “el registro todavía no existe” se elimina sólo cuando el
  manifiesto certifique la operación; hasta entonces se conserva.

## 6. `approved/src/contracts/capabilities.json`

Añadir la entrada (estado inicial, fail-closed):

```json
{
  "operation": "onboarding.acceptNorms",
  "group": "onboarding",
  "classification": "AVAILABLE_AFTER_BOUNDED_FIX",
  "available": false,
  "reasonCode": "NORMS_VERSION_NOT_APPROVED",
  "evidence": null,
  "physicalSubstrate": "RPC onboarding_accept_norms(text,text) + onboarding_norms_receipts",
  "missing": "OWNER_DECISION_REQUIRED = NORMS_VERSION_APPROVAL",
  "phase": "R1"
}
```

Promoción posterior sólo con evidencia viva:

- `NORMS_RECEIPT_SERVER_TIMESTAMP`
- `NORMS_RECEIPT_IDEMPOTENT`
- `NORMS_RECEIPT_RELOADED_ON_SESSION_RESTORE`
- `NORMS_RECEIPT_FORGED_WRITE_DENIED`
- `NORMS_STAGE_BEFORE_PHOTO`
- `ONBOARDING_CAN_COMPLETE_TRUE_ONLY_AFTER_NORMS`

## 7. Pruebas a añadir

- `src/test/onboarding-norms.test.ts`: mapea `stage:'norms'`, acepta versión
  vigente, rechaza versión distinta (`POLICY_REQUIRED`), exige
  `clientMutationId`, no confirma sin `requirements.norms.satisfied`.
- `src/test/route-norms.test.tsx`: la casilla está deshabilitada con
  `available:false` y operable con la capacidad certificada; el paso no se
  completa por estado local.
- Actualizar guards de fall-closed (`revision4`, `revision5`, `capability`,
  `design2`) sólo al promover la operación.

## 8. Orden de ejecución

1. Owner aprueba y publica la versión legal de Normas.
2. Owner ejecuta `QA_NORMS_RECORDABLE_ONEPASTE.sql` (reemplazando
   `<<NORMS_VERSION>>`) y luego `VERIFIER_READ_ONLY.sql`.
3. Se implementa este candidato con una versión de QA desechable.
4. QA vivo: age/policy → norms + recibo → photo → complete → eligible.
5. Sólo entonces se promueve `onboarding.acceptNorms` en el manifiesto.

## 9. Rollback de contrato

Revertir los seis archivos anteriores y eliminar la entrada del manifiesto.
El rollback SQL está en `QA_NORMS_ROLLBACK.sql`.
