import bcrypt from 'bcryptjs';
import { env, isWorkerRuntime } from '../config/env.js';

const PBKDF2_ITERATIONS = 100_000;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function derivePbkdf2(
  plainPassword: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(plainPassword),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derived = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return new Uint8Array(derived);
}

async function hashWithPbkdf2(plainPassword: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await derivePbkdf2(plainPassword, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(derived)}`;
}

async function verifyPbkdf2(
  plainPassword: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  const salt = fromHex(parts[2]);
  const expected = fromHex(parts[3]);
  if (!Number.isInteger(iterations) || iterations < 10_000 || !salt || !expected) {
    return false;
  }
  const actual = await derivePbkdf2(plainPassword, salt, iterations);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i += 1) {
    diff |= actual[i] ^ expected[i];
  }
  return diff === 0;
}

/**
 * Hashes a plain-text password before persistence:
 * - Node/Docker/Tests: bcryptjs (>=12 rounds in production)
 * - Cloudflare Workers: Web Crypto PBKDF2-SHA256 (native BoringSSL, stays under isolate CPU limits)
 */
export async function hashPassword(plainPassword: string): Promise<string> {
  if (isWorkerRuntime()) {
    return hashWithPbkdf2(plainPassword);
  }
  const saltRounds = env.NODE_ENV === 'test' ? 10 : 12;
  return bcrypt.hash(plainPassword, saltRounds);
}

/** Verifies a plain-text password against a stored bcrypt or PBKDF2 hash. */
export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  if (passwordHash.startsWith('pbkdf2$')) {
    return verifyPbkdf2(plainPassword, passwordHash);
  }
  return bcrypt.compare(plainPassword, passwordHash);
}
