// Room to breathe between two missions, and the whole country without any.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BREAK, Pace, finished } from '../src/story/pace.js';

test('ten minutes after every mission, and then the story goes on by itself', () => {
  const P = new Pace(); P.update(0.1, 3); assert.equal(P.quiet, false, 'nothing finished yet'); P.update(0.1, 4); assert.equal(BREAK, 600); assert.ok(P.quiet && P.peace); assert.match(P.lines[0][0], /ten minutes/i); assert.ok(P.holds('bank') && P.holds('tower')); assert.ok(!P.holds('thrown') && !P.holds('drive') && !P.holds('roof'), 'what has begun is never cut off');
  for (let t = 0; t < 300; t++) P.update(1, 4); assert.equal(P.goal().sub, 'The story goes on in 5:00'); for (let t = 0; t < 50; t++) P.update(1, 4, false); assert.equal(P.clock, '5:00', 'a scene does not use it up'); for (let t = 0; t < 301; t++) P.update(1, 4); assert.equal(P.quiet, false); assert.ok(P.cues.includes('on')); assert.ok(P.lines.some(([l]) => /One more minute/.test(l)));
});
test('you can go on sooner, have no breaks at all, or no story at all', () => {
  const P = new Pace(); P.update(1, 0); P.update(1, 1); P.go(); assert.ok(!P.quiet); P.set('on'); P.update(1, 2); assert.ok(!P.quiet); P.set('free'); assert.ok(P.quiet && P.free && P.holds('road')); assert.equal(P.goal(), null); P.update(9999, 2); assert.ok(P.quiet); P.brawl = 5; assert.ok(!P.peace, 'hit one of them and they hit back'); P.update(6, 2); assert.ok(P.peace);
  const Q = new Pace(); Q.load(JSON.parse(JSON.stringify(P.save()))); assert.equal(Q.mode, 'free'); const R = new Pace(); R.update(1, 0); R.update(1, 1); R.update(100, 1); Q.load(R.save()); assert.equal(Q.mode, 'breaks'); assert.equal(Q.left, 499); Q.update(1, 7); assert.equal(Q.left, 498, 'loading a game is not finishing a mission'); Q.load({ mode: 'nonsense', left: 1e9 }); assert.equal(Q.mode, 'breaks'); assert.equal(Q.left, BREAK);
});
test('every great step of the three stories counts as a mission once', () => {
  const w = { story: { hired: false, torn: 0 }, feud: { stage: 'quiet' }, khar: { stage: 'wait' }, passage: { doorOpen: false }, deep: { works: { open: false }, colour: 0, height: 0, water: 0, heard: false, palace: { w: { open: false }, free: false } } }; assert.equal(finished(w), 0); w.story = { hired: true, torn: 5 }; w.feud.stage = 'done'; assert.equal(finished(w), 7); const n = ['bank', 'thrown', 'den', 'drive', 'van', 'papers', 'tower', 'roof', 'over'].map((stage) => finished({ ...w, khar: { stage } }) - 7); assert.deepEqual(n, [0, 0, 1, 1, 2, 2, 3, 3, 4]);
});
