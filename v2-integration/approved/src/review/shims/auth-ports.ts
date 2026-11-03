/** Dev-only review: retain the fixture session rather than attach a real auth adapter. */
import type { Ports } from '@/contracts/ports';

export function attachAuthSessionPorts(base: Ports): Ports {
  return base;
}
