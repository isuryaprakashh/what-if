import test from 'node:test';
import assert from 'node:assert/strict';
import { plain, note } from '../src/systems/plain.js';

test('tasks keep every language and lose emojis', () => {
  assert.equal(plain('  Call 👩‍👩‍👧 mum 🇮🇳 ❤️ ', 60), 'Call mum'); assert.equal(plain('👍👍', 60), ''); assert.equal(plain('!!! ...', 60), '');
  assert.equal(plain('अम्मा को फ़ोन करना 📞', 60), 'अम्मा को फ़ोन करना'); assert.equal(plain('அம்மாவை அழைக்க', 60), 'அம்மாவை அழைக்க');
  assert.equal(plain('Pay bill #3', 60), 'Pay bill #3'); assert.equal(plain('a\u0000b\u202Ec\nd', 60), 'a b c d'); assert.equal(plain(null, 9), ''); assert.equal(plain({}, 60), '[object Object]');
  assert.equal(plain('x'.repeat(99), 60).length, 60);
});
test('feedback keeps emojis, line breaks and whole characters', () => {
  assert.equal(note(' 👍👍 ', 10), '👍👍'); assert.equal(note('a\r\nb\n\n\n\nc', 99), 'a\nb\n\nc'); assert.equal(note('😀😀😀', 2), '😀😀'); assert.equal(note(5, 9), ''); assert.equal(note(' \n\t ', 9), '');
});
