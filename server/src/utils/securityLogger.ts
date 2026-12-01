import { env } from '../config/env.js';

export type SecurityEventType =
  | 'AUTH_LOGIN_FAILED'
  | 'AUTH_DEACTIVATED_BLOCKED'
  | 'AUTH_PROFILE_UPDATED'
  | 'AUTH_PASSWORD_CHANGED'
  | 'RBAC_ACCESS_DENIED'
  | 'ADMIN_USER_STATUS_CHANGED'
  | 'RATE_LIMIT_EXCEEDED';

export interface SecurityAuditEvent {
  timestamp: string;
  event: SecurityEventType;
  details: Record<string, unknown>;
}

const SENSITIVE_KEY_PATTERN =
  /password|passphrase|secret|token|authorization|apikey|api_key|cookie/i;

const MAX_RECENT_EVENTS = 100;
const recentEvents: SecurityAuditEvent[] = [];

function redactSensitiveDetails(
  details: Record<string, unknown>,
): Record<string, unknown> {
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(details)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

/** Records a structured OWASP A09 security event with automatic redaction of sensitive keys. */
export function logSecurityEvent(
  event: SecurityEventType,
  details: Record<string, unknown> = {},
): SecurityAuditEvent {
  const record: SecurityAuditEvent = {
    timestamp: new Date().toISOString(),
    event,
    details: redactSensitiveDetails(details),
  };

  recentEvents.push(record);
  if (recentEvents.length > MAX_RECENT_EVENTS) {
    recentEvents.shift();
  }

  if (env.NODE_ENV !== 'test') {
    console.warn('[SecurityAudit]', JSON.stringify(record));
  }

  return record;
}

export function getRecentSecurityEvents(): SecurityAuditEvent[] {
  return [...recentEvents];
}

export function clearSecurityEventsForTests(): void {
  recentEvents.length = 0;
}
