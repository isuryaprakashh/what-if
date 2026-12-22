import test from 'node:test';
import assert from 'node:assert/strict';
import * as r from '../src/systems/rules.js';
import { TASKS } from '../src/content/story.js';

const fresh = () => TASKS.map(r.newTask);

test('start young and at full speed', () => {
  const w = r.weightOf(fresh());
  assert.equal(w, 0); assert.equal(r.stageFor(w), 0); assert.equal(r.speedFor(w), 1);
});
test('postponing ages and slows, finishing reverses it', () => {
  const t = fresh();
  t.forEach(r.postpone);
  assert.equal(r.stageFor(r.weightOf(t)), 3);
  assert.ok(r.speedFor(r.weightOf(t)) < 1);
  t.forEach(r.finish);
  assert.equal(r.stageFor(r.weightOf(t)), 0); assert.equal(r.speedFor(r.weightOf(t)), 1);
});
test('never slower than 60 percent, never past stage 4', () => {
  assert.equal(r.speedFor(99), 0.6); assert.equal(r.stageFor(99), 4);
});
test('tomorrow runs out, and closed tasks stay closed', () => {
  const [t] = fresh();
  assert.ok(r.postpone(t) && r.postpone(t) && r.postpone(t));
  assert.equal(r.postpone(t), false);
  assert.ok(r.letGo(t)); assert.equal(r.finish(t), false); assert.equal(r.postpone(t), false);
});
test('a dodged task is bigger and harder to start', () => {
  const [t] = fresh(); const [h, s] = [r.holdMs(t), r.shadowScale(t)];
  r.postpone(t);
  assert.ok(r.holdMs(t) > h && r.shadowScale(t) > s);
});
test('Tomorrow Me reacts to the right moment', () => {
  const t = fresh();
  r.postpone(t[0]); assert.equal(r.momentFor('tomorrow', t[0], t), 'firstTomorrow');
  t.slice(1).forEach(r.postpone); assert.equal(r.momentFor('tomorrow', t[3], t), 'heavy');
  r.finish(t[0]); assert.equal(r.momentFor('start', t[0], t), 'faced');
  r.letGo(t[1]); assert.equal(r.momentFor('letgo', t[1], t), 'letgo');
  r.finish(t[2]); r.finish(t[3]); assert.equal(r.momentFor('start', t[3], t), 'faced');
});
test('finishing a task that was never postponed is not a Tomorrow Me moment', () => {
  const t = fresh(); r.finish(t[0]); assert.equal(r.momentFor('start', t[0], t), null);
});
test('he is older than you, and young once nothing is left', () => {
  assert.equal(r.tomorrowStage(0), 0); assert.equal(r.tomorrowStage(1), 3); assert.equal(r.tomorrowStage(99), 4);
});
test('more dodges bring more doubts', () => {
  const t = { doubts: ['a', 'b', 'c', 'd', 'e'], dodges: 0 };
  assert.equal(r.doubtsFor(t).length, 2); t.dodges = 3; assert.equal(r.doubtsFor(t).length, 5);
});
test('letting go costs a guide and gets harder', () => {
  const t = fresh(); const ms = r.goodbyeMs(t); assert.equal(r.guidesLeft(t), 3); assert.equal(r.goodbyeDoubts(['a', 'b', 'c'], t).length, 1);
  r.letGo(t[0]); assert.equal(r.guidesLeft(t), 2); assert.equal(r.guidesLeft(t, 1), 1); assert.ok(r.goodbyeMs(t) > ms); assert.equal(r.goodbyeDoubts(['a', 'b', 'c'], t).length, 2);
  r.finish(t[1]); assert.equal(r.guidesLeft(t), 2);
  r.letGo(t[2]); r.letGo(t[3]); assert.equal(r.guidesLeft(t, 2), 0); assert.equal(r.endingFor(t), 'acceptance');
  const u = fresh(); u.forEach(r.letGo); assert.equal(r.endingFor(u), 'quiet');
});
test('each ending is reachable', () => {
  const t = fresh(); t.forEach(r.finish); assert.equal(r.endingFor(t), 'freedom');
  const u = fresh(); u.slice(0, 2).forEach(r.letGo); u.slice(2).forEach(r.finish); assert.equal(r.endingFor(u), 'acceptance');
  const v = fresh(); v.slice(1).forEach(r.finish); r.postpone(v[0]); assert.equal(r.endingFor(v), 'tomorrow');
});
