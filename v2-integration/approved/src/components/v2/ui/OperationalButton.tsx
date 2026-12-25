import type { Operation } from '@/contracts/ports';
import { useCapability } from '@/v2/capability';
import { Button, type ButtonProps } from './Button';

/** Same approved button; unavailable operations cannot appear operable. */
export function OperationalButton({ operation, entityAllows = true, disabled, ...props }: ButtonProps & { operation: Operation; entityAllows?: boolean }) {
  const capability = useCapability(operation, entityAllows);
  return <Button {...props} disabled={disabled || !capability.allowed} />;
}