function isPrivateOrReservedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.startsWith('fe80:') ||
    host.startsWith('fc') ||
    host.startsWith('fd')
  ) {
    return true;
  }

  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((part) => Number(part));
    if (octets.some((o) => Number.isNaN(o) || o < 0 || o > 255)) {
      return true;
    }
    const [a, b] = octets;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    ) {
      return true;
    }
  }

  return false;
}

/** Validates user-supplied public HTTP(S) URLs, blocking XSS schemes, credentials, and private/metadata IPs. */
export function isSafePublicHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    if (parsed.username || parsed.password) {
      return false;
    }
    if (!parsed.hostname || isPrivateOrReservedHostname(parsed.hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/** Enforces HTTPS and an explicit hostname allowlist before any server-side outbound fetch (A10 SSRF). */
export function assertAllowedOutboundUrl(
  rawUrl: string,
  allowedHosts: readonly string[],
): URL {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'https:') {
    throw new Error('Outbound server URL must use HTTPS');
  }
  const normalizedHost = parsed.hostname.toLowerCase();
  const normalizedAllowed = allowedHosts.map((h) => h.toLowerCase());
  if (
    isPrivateOrReservedHostname(normalizedHost) ||
    !normalizedAllowed.includes(normalizedHost)
  ) {
    throw new Error(`Outbound host "${parsed.hostname}" is not allowlisted`);
  }
  return parsed;
}
