import { normalizeAccessKey } from './key.js';

export async function verifyAccessKey(input, config, webCrypto = globalThis.crypto) {
  if (!config?.digest || !config?.salt || !webCrypto?.subtle) return false;
  const normalized = normalizeAccessKey(input);
  if (!normalized) return false;
  const encoder = new TextEncoder();
  const key = await webCrypto.subtle.importKey('raw', encoder.encode(normalized), 'PBKDF2', false, ['deriveBits']);
  const salt = Uint8Array.from(atob(config.salt), (char) => char.charCodeAt(0));
  const derived = new Uint8Array(await webCrypto.subtle.deriveBits({
    name: 'PBKDF2', salt, iterations: config.iterations, hash: 'SHA-256',
  }, key, 256));
  const expected = Uint8Array.from(atob(config.digest), (char) => char.charCodeAt(0));
  if (derived.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < derived.length; i++) difference |= derived[i] ^ expected[i];
  return difference === 0;
}
