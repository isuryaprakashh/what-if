import test from 'node:test';
import assert from 'node:assert/strict';
import { safeLook, lookFromWords, HIM } from '../src/art/looks.js';
test('strange AI answers become a drawable look', () => {
  const l = safeLook({ skin: 'red', style: 'mohawk', headwear: 5, top: '#12F', outfit: null, glasses: 'yes' });
  assert.equal(l.skin, HIM.skin); assert.equal(l.style, 'short'); assert.equal(l.headwear, 'none'); assert.equal(l.top, HIM.top); assert.equal(l.glasses, false);
  assert.deepEqual(safeLook(null), safeLook({}));
});
test('words still work without AI', () => {
  const l = lookFromWords('Curly brown hair, glasses, a red jacket and blue jeans');
  assert.equal(l.style, 'curly'); assert.equal(l.outfit, 'jacket'); assert.ok(l.glasses); assert.equal(l.top, '#c8443c'); assert.equal(l.pants, '#4a78c8'); assert.equal(l.hair, '#6a4030');
});
