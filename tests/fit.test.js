import test from 'node:test';
import assert from 'node:assert/strict';
import { measure } from '../src/systems/fit.js';

test('the game fills wide screens and keeps the page on narrow ones', () => {
  assert.deepEqual(measure(1280, 720), { w: 1280, z: 1, left: 0, right: 1280, bottom: 720 });
  assert.equal(measure(1920, 1080).w, 1280); assert.equal(measure(390, 844).w, 1280); assert.equal(measure(1024, 768, 20).z, 1);
  const phone = measure(852, 393); assert.equal(phone.w, 1561); assert.equal((phone.left + phone.right) / 2, 640);
  assert.equal(measure(5000, 300).w, 2100); assert.ok(measure(0, 0).w >= 1280);
});
test('the page moves above the home bar', () => {
  const v = measure(844, 248, 21); assert.ok(v.z < 0.92 && v.z > 0.87); assert.ok(Math.abs(720 * v.z - 720 * (248 - 21) / 248) < 0.01); assert.ok(v.bottom > 720);
});
