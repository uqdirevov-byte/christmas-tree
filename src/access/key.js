const ACCESS_KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeAccessKey(value) {
  return String(value ?? '').normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function formatAccessKey(value) {
  return normalizeAccessKey(value).match(/.{1,4}/g)?.join('-') ?? '';
}

export { ACCESS_KEY_ALPHABET };
