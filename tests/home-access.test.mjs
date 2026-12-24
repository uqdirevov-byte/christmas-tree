import assert from 'node:assert/strict';
import { pbkdf2Sync } from 'node:crypto';
import test from 'node:test';
import { formatAccessKey, normalizeAccessKey } from '../src/access/key.js';
import { verifyAccessKey } from '../src/access/verifyKey.js';

const salt = Buffer.from('galaxy-test-salt');
const iterations = 1000;
const digest = pbkdf2Sync('ABCD2345EFGH6789', salt, iterations, 32, 'sha256').toString('base64');
const config = { salt: salt.toString('base64'), iterations, digest };

test('normalizes formatted access keys before checking them', () => {
  assert.equal(normalizeAccessKey(' abcd-2345 efgh 6789 '), 'ABCD2345EFGH6789');
  assert.equal(formatAccessKey('abcd2345efgh6789'), 'ABCD-2345-EFGH-6789');
});

test('accepts the configured key across case and separators and rejects other input', async () => {
  assert.equal(await verifyAccessKey('abcd-2345-efgh-6789', config), true);
  assert.equal(await verifyAccessKey('ABCD 2345 EFGH 6789', config), true);
  assert.equal(await verifyAccessKey('', config), false);
  assert.equal(await verifyAccessKey('WRONG-2345-EFGH-6789', config), false);
  assert.equal(await verifyAccessKey('anything', null), false);
});
