/**
 * Hosts que pueden ver la entrada local al harness. Se comparan exactos: ni
 * subdominios, ni IPs privadas, ni producción.
 */
const LOCAL_DEMO_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

export function isLocalDemoHostname(hostname: string): boolean {
  // `window.location.hostname` conserva los corchetes del literal IPv6.
  const bare =
    hostname.startsWith("[") && hostname.endsWith("]") ? hostname.slice(1, -1) : hostname;
  return LOCAL_DEMO_HOSTS.has(bare);
}
