import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlan, parseWorld, kindOf } from '../src/systems/parse.js';
import { THEMES } from '../src/worlds/themes.js';

const titles = (t) => parsePlan(t).tasks.map((x) => x.title);
test('messy thoughts become short tasks without AI', () => {
  assert.deepEqual(titles('my resume is so old, still have not replied to my friend, and I should start exercising'), ['Update my resume', 'Reply to my friend', 'Start exercising']);
  assert.deepEqual(titles('I want to get an internship but my resume is old, the assignment is due, and I still have not called home...'), ['Get an internship', 'Update my resume', 'Finish my assignment', 'Call home']);
  assert.deepEqual(titles('- pay the electricity bill\n- book the dentist\n3. my room is a mess'), ['Pay the electricity bill', 'Book the dentist', 'Clean my room']);
  assert.deepEqual(titles("I need to study for maths. I haven't paid rent yet. Call mum 📞"), ['Study for maths', 'Pay rent', 'Call mum']);
  assert.deepEqual(titles("ugh so much to do. gym?? havent gone in weeks. mom's birthday gift, dbms assignment due tomorrow"), ['Gym', "Mom's birthday gift", 'Dbms assignment due tomorrow']);
  assert.deepEqual(titles('I was supposed to submit the form yesterday, email prof. Kumar'), ['Submit the form yesterday', 'Email prof. Kumar']);
  assert.deepEqual(titles('zip, zap, zop, call mum, pay rent, study'), ['Zip', 'Call mum', 'Pay rent', 'Study']);
});
test('odd input is safe', () => {
  assert.deepEqual(titles(''), []); assert.deepEqual(titles('👍👍 !!!'), []); assert.deepEqual(titles(null), []); assert.deepEqual(titles('call mum, call mum'), ['Call mum']);
  assert.deepEqual(titles('अम्मा को फ़ोन करना'), ['अम्मा को फ़ोन करना']); assert.equal(titles('a1, b2x, c3x, d4x, e5x, f6x, g7x').length, 4);
  assert.ok(titles('x'.repeat(500)).every((t) => t.length <= 40)); assert.ok(titles('I have to finish the very long chapter about the history of the city and more').every((t) => t.length <= 40));
  assert.equal(parsePlan('I want to die').care, true);
});
test('every kind of task has a picture, a step and a real world', () => {
  assert.equal(kindOf('Call home').icon, 'phone'); assert.equal(kindOf('Reply to my friend').icon, 'letter'); assert.equal(kindOf('Study for maths').icon, 'book');
  for (const t of ['Call home', 'Reply', 'Pay rent', 'Study', 'Run', 'Clean', 'Zzz', undefined]) { const w = parseWorld([t]); assert.ok(THEMES[w.theme] && w.name, t); }
});
