import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { ACCESS_KEY_ALPHABET, formatAccessKey, normalizeAccessKey } from '../src/access/key.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const supplied = process.argv.slice(2).join(' ').trim();
const generated = Array.from({ length: 16 }, () => ACCESS_KEY_ALPHABET[randomInt(ACCESS_KEY_ALPHABET.length)]).join('');
const normalized = normalizeAccessKey(supplied || generated);
if (supplied ? normalized.length < 4 : normalized.length < 16) {
  console.error('The access key must contain at least 8 letters or digits.');
  process.exit(1);
}
const key = supplied ? normalized : formatAccessKey(generated);
const envPath = path.join(root, '.env.local');
const existing = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
const retained = existing.split(/\r?\n/).filter((line) => line && !line.startsWith('HOME_ACCESS_KEY='));
retained.push('HOME_ACCESS_KEY=' + key);
writeFileSync(envPath, retained.join('\n') + '\n', { encoding: 'utf8', mode: 0o600 });
mkdirSync(path.join(root, 'output'), { recursive: true });
writeFileSync(path.join(root, 'output', 'home-access-key.txt'), key + '\n', 'utf8');
console.log('访问密钥：' + key);
console.log('已保存到 .env.local（不提交到 Git）。重新构建或重启服务后生效。');
