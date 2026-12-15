import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = import.meta.url ? fileURLToPath(import.meta.url) : '';
const __dirname = __filename ? path.dirname(__filename) : '';

const candidateEnvPaths = [
  ...(typeof process !== 'undefined' && typeof process.cwd === 'function'
    ? [path.resolve(process.cwd(), '.env')]
    : []),
  ...(__dirname ? [path.resolve(__dirname, '../../../.env')] : []),
];

try {
  for (const envPath of candidateEnvPaths) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath });
      break;
    }
  }
} catch {
  // Ignore filesystem access errors in serverless runtimes without local .env files
}

export const DEV_DEFAULT_JWT_SECRET = 'dev-only-change-me-in-production-32-chars';

let workerEnvBindings: Record<string, unknown> | null = null;

/** Registers Cloudflare Worker environment bindings for dynamic runtime resolution. */
export function setWorkerEnv(bindings: Record<string, unknown> | null): void {
  workerEnvBindings = bindings;
}

export function isWorkerRuntime(): boolean {
  return workerEnvBindings !== null;
}

function readEnvVar(key: string): string | undefined {
  const bound = workerEnvBindings?.[key];
  if (typeof bound === 'string') {
    return bound;
  }
  return process.env[key];
}

function parseOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

function isTestEnv(): boolean {
  return readEnvVar('NODE_ENV') === 'test' || Boolean(process.env.VITEST);
}

export const env = {
  get PORT(): number {
    return Number(readEnvVar('PORT')) || 4000;
  },
  get NODE_ENV(): string {
    return readEnvVar('NODE_ENV') || 'development';
  },
  get USE_PGLITE(): boolean {
    return readEnvVar('USE_PGLITE') !== 'false';
  },
  get PGLITE_DATA_DIR(): string {
    return readEnvVar('PGLITE_DATA_DIR') || './data/pglite';
  },
  get DATABASE_URL(): string {
    return (
      readEnvVar('DATABASE_URL') ||
      'postgresql://postgres:postgres@localhost:5432/prompthub'
    );
  },
  get JWT_SECRET(): string {
    return readEnvVar('JWT_SECRET') || DEV_DEFAULT_JWT_SECRET;
  },
  get JWT_EXPIRES_IN(): string {
    return readEnvVar('JWT_EXPIRES_IN') || '7d';
  },
  get JWT_REMEMBER_EXPIRES_IN(): string {
    return readEnvVar('JWT_REMEMBER_EXPIRES_IN') || '30d';
  },
  get JWT_SESSION_EXPIRES_IN(): string {
    return readEnvVar('JWT_SESSION_EXPIRES_IN') || '12h';
  },
  get CORS_ORIGINS(): string[] {
    return parseOrigins(
      readEnvVar('CORS_ORIGIN') || 'http://localhost:5173',
    );
  },
  get OPENROUTER_API_KEY(): string {
    return isTestEnv() ? '' : readEnvVar('OPENROUTER_API_KEY') || '';
  },
  get OPENROUTER_MODEL(): string {
    return readEnvVar('OPENROUTER_MODEL') || 'openrouter/free';
  },
  get GEMINI_API_KEY(): string {
    return isTestEnv() ? '' : readEnvVar('GEMINI_API_KEY') || '';
  },
  get AUTO_MIGRATE(): boolean {
    return readEnvVar('AUTO_MIGRATE') !== 'false';
  },
  get AUTO_SEED(): boolean {
    return readEnvVar('AUTO_SEED') === 'true';
  },
};

/** Fail-fast check ensuring production never boots with a weak or default JWT_SECRET (OWASP A02/A05). */
export function assertProductionSecrets(config: {
  NODE_ENV: string;
  JWT_SECRET: string;
}): void {
  if (config.NODE_ENV !== 'production') {
    return;
  }
  if (
    !config.JWT_SECRET ||
    config.JWT_SECRET === DEV_DEFAULT_JWT_SECRET ||
    config.JWT_SECRET.length < 32
  ) {
    throw new Error(
      'Production startup refused: JWT_SECRET must be at least 32 characters and not the development default.',
    );
  }
}
