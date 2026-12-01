import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const candidateEnvPaths = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(__dirname, '../../../.env'),
];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

export const DEV_DEFAULT_JWT_SECRET = 'dev-only-change-me-in-production-32-chars';

function parseOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

const isTestEnv =
  process.env.NODE_ENV === 'test' || Boolean(process.env.VITEST);

export const env = {
  PORT: Number(process.env.PORT) || 4000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  USE_PGLITE: process.env.USE_PGLITE !== 'false',
  PGLITE_DATA_DIR: process.env.PGLITE_DATA_DIR || './data/pglite',
  DATABASE_URL:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/prompthub',
  JWT_SECRET: process.env.JWT_SECRET || DEV_DEFAULT_JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  JWT_REMEMBER_EXPIRES_IN: process.env.JWT_REMEMBER_EXPIRES_IN || '30d',
  JWT_SESSION_EXPIRES_IN: process.env.JWT_SESSION_EXPIRES_IN || '12h',
  CORS_ORIGINS: parseOrigins(
    process.env.CORS_ORIGIN || 'http://localhost:5173',
  ),
  OPENROUTER_API_KEY: isTestEnv ? '' : process.env.OPENROUTER_API_KEY || '',
  OPENROUTER_MODEL: process.env.OPENROUTER_MODEL || 'openrouter/free',
  GEMINI_API_KEY: isTestEnv ? '' : process.env.GEMINI_API_KEY || '',
  AUTO_MIGRATE: process.env.AUTO_MIGRATE !== 'false',
  AUTO_SEED: process.env.AUTO_SEED === 'true',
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
