/**
 * Worker-safe `iconv-lite` stub aliased in `wrangler.toml`.
 * `iconv-lite`'s CJS entry checks `process.versions.node` and invokes `require("./streams")`,
 * which esbuild's browser/workerd resolution stubs out as `{}` under Cloudflare Workers.
 * Express `raw-body` only needs `getDecoder(encoding)` with `.write(chunk)` and `.end()`.
 */
export function encodingExists(encoding: string): boolean {
  try {
    new TextDecoder(encoding);
    return true;
  } catch {
    return false;
  }
}

export function getDecoder(encoding: string): {
  write(chunk: Uint8Array): string;
  end(): string;
} {
  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(encoding);
  } catch {
    throw new Error(`Encoding not recognized: '${encoding}'`);
  }
  return {
    write(chunk: Uint8Array): string {
      return decoder.decode(chunk, { stream: true });
    },
    end(): string {
      return decoder.decode();
    },
  };
}

export function decode(buf: Uint8Array, encoding = 'utf-8'): string {
  return new TextDecoder(encoding).decode(buf);
}

export function encode(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

export default {
  encodingExists,
  getDecoder,
  decode,
  encode,
};
