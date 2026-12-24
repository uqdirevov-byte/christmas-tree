import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { VIDEO } from '../src/video/config.js';

const root = fileURLToPath(new URL('../', import.meta.url));

test('every hanging slot points to a unique local photo that is included in the public build', () => {
  assert.equal(VIDEO.photos.length, 15);
  assert.equal(VIDEO.frameCount, VIDEO.photos.length);
  assert.equal(new Set(VIDEO.photos.map((photo) => photo.src)).size, VIDEO.photos.length);
  for (const photo of VIDEO.photos) {
    assert.ok(photo.aspect > 0.6 && photo.aspect < 1.4, photo.src);
    assert.ok(existsSync(path.join(root, 'public', photo.src)), photo.src);
  }
});

test('the personalized blessing is kept verbatim', () => {
  assert.equal(VIDEO.blessing.join(''), '祝我的宝宝永远平平安安，永远无难');
});
