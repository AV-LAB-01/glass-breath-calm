// Glass Breath Calm — pure-logic tests (node --test).
// Run from the app dir: node --test tests/app.test.js
const assert = require('assert');
const test = require('node:test');
const BC = require('../app.js');

test('module surface is exported', () => {
  assert.ok(BC, 'BreathCalm module loaded');
  assert.ok(BC.PATTERNS, 'PATTERNS present');
  assert.ok(BC.PATTERN_KEYS, 'PATTERN_KEYS present');
  assert.strictEqual(typeof BC.createStepper, 'function');
  assert.strictEqual(typeof BC.phaseAt, 'function');
  assert.strictEqual(typeof BC.buildSession, 'function');
  assert.strictEqual(typeof BC.formatSeconds, 'function');
});

test('exposes exactly the 4 breathing patterns', () => {
  assert.deepStrictEqual(BC.PATTERN_KEYS, ['4-7-8', 'box', 'resonant', 'extended']);
  assert.deepStrictEqual(Object.keys(BC.PATTERNS).sort(), ['4-7-8', 'box', 'extended', 'resonant']);
});

test('pattern cycle durations are correct', () => {
  assert.strictEqual(BC.cycleDuration(BC.PATTERNS['4-7-8']), 4 + 7 + 8);   // 19
  assert.strictEqual(BC.cycleDuration(BC.PATTERNS['box']), 4 + 4 + 4 + 4); // 16
  assert.strictEqual(BC.cycleDuration(BC.PATTERNS['resonant']), 5 + 5 + 5 + 5); // 20
  assert.strictEqual(BC.cycleDuration(BC.PATTERNS['extended']), 4 + 4 + 8); // 16
});

test('4-7-8 has Inhale/Hold/Exhale phases', () => {
  const phases = BC.PATTERNS['4-7-8'].phases;
  assert.strictEqual(phases.length, 3);
  assert.strictEqual(phases[0].label, 'Inhale');
  assert.strictEqual(phases[1].label, 'Hold');
  assert.strictEqual(phases[2].label, 'Exhale');
});

test('getPattern falls back to 4-7-8 for unknown keys', () => {
  assert.strictEqual(BC.getPattern('nope'), BC.PATTERNS['4-7-8']);
});

test('formatSeconds handles seconds and minutes', () => {
  assert.strictEqual(BC.formatSeconds(0), '00');
  assert.strictEqual(BC.formatSeconds(5), '05');
  assert.strictEqual(BC.formatSeconds(9), '09');
  assert.strictEqual(BC.formatSeconds(65), '01:05');
  assert.strictEqual(BC.formatSeconds(125), '02:05');
  assert.strictEqual(BC.formatSeconds(-3), '00');
  assert.strictEqual(BC.formatSeconds(59.7), '59');
  assert.strictEqual(BC.formatSeconds(3661), '61:01');
});

test('countdownNumber rounds up until the phase ends', () => {
  assert.strictEqual(BC.countdownNumber(4), 4);
  assert.strictEqual(BC.countdownNumber(3.9), 4);
  assert.strictEqual(BC.countdownNumber(0.1), 1);
  assert.strictEqual(BC.countdownNumber(-5), 0);
});

test('clampRounds defaults bad input to 1 and caps at 99', () => {
  assert.strictEqual(BC.clampRounds(0), 1);
  assert.strictEqual(BC.clampRounds(-3), 1);
  assert.strictEqual(BC.clampRounds(NaN), 1);
  assert.strictEqual(BC.clampRounds('3'), 3);
  assert.strictEqual(BC.clampRounds(999), 99);
  assert.strictEqual(BC.clampRounds(5), 5);
});

test('buildSession materialises flat phase list and total', () => {
  const s = BC.buildSession('box', 3);
  // box = 4 phases, 3 rounds => 12 flat phases
  assert.strictEqual(s.flat.length, 12);
  assert.strictEqual(s.rounds, 3);
  assert.strictEqual(s.cycleDuration, 16);
  assert.strictEqual(s.total, 48);
  // every flat entry carries its 1-based round number
  assert.strictEqual(s.flat[0].round, 1);
  assert.strictEqual(s.flat[3].round, 1);
  assert.strictEqual(s.flat[4].round, 2);
  assert.strictEqual(s.flat[11].round, 3);
  assert.strictEqual(s.flat[11].index, 11);
});

test('buildSession clamps rounds and unknown pattern falls back', () => {
  const s = BC.buildSession('nope', 0);
  assert.strictEqual(s.rounds, 1);
  assert.strictEqual(s.patternKey, 'nope'); // preserved
  assert.strictEqual(s.flat.length, 3); // 4-7-8 has 3 phases
});

test('phaseAt returns first phase at elapsed 0', () => {
  const s = BC.buildSession('4-7-8', 1);
  const p = BC.phaseAt(s.flat, 0, s.total);
  assert.strictEqual(p.phase.label, 'Inhale');
  assert.strictEqual(p.remaining, 4);
  assert.strictEqual(p.round, 1);
  assert.strictEqual(p.complete, false);
});

test('phaseAt advances phases at boundaries (4-7-8)', () => {
  const s = BC.buildSession('4-7-8', 1); // total 19: Inhale[0-4] Hold[4-11] Exhale[11-19]
  let p = BC.phaseAt(s.flat, 4, s.total);
  assert.strictEqual(p.phase.label, 'Hold');
  assert.strictEqual(p.round, 1);
  p = BC.phaseAt(s.flat, 11, s.total);
  assert.strictEqual(p.phase.label, 'Exhale');
  p = BC.phaseAt(s.flat, 18.9, s.total);
  assert.strictEqual(p.phase.label, 'Exhale');
  assert.ok(Math.abs(p.remaining - 0.1) < 1e-9);
});

test('phaseAt rolls rounds on box pattern (cycle 16, 2 rounds)', () => {
  const s = BC.buildSession('box', 2); // total 32
  // elapsed 15.9 -> still round 1, last Hold phase
  let p = BC.phaseAt(s.flat, 15.9, s.total);
  assert.strictEqual(p.round, 1);
  assert.strictEqual(p.phase.label, 'Hold');
  assert.ok(Math.abs(p.remaining - 0.1) < 1e-9);
  // elapsed exactly 16 -> start of round 2, Inhale
  p = BC.phaseAt(s.flat, 16, s.total);
  assert.strictEqual(p.round, 2);
  assert.strictEqual(p.phase.label, 'Inhale');
  assert.strictEqual(p.remaining, 4);
});

test('phaseAt reports complete at/past total on last phase', () => {
  const s = BC.buildSession('box', 1); // total 16
  const p = BC.phaseAt(s.flat, 16, s.total);
  assert.strictEqual(p.complete, true);
  assert.strictEqual(p.phase.label, 'Hold');
  assert.strictEqual(p.remaining, 0);
  const past = BC.phaseAt(s.flat, 999, s.total);
  assert.strictEqual(past.complete, true);
});

test('manualClock advances and createStepper drives time deterministically', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('box', 1, clk); // total 16s
  assert.strictEqual(step.status, 'idle');
  assert.strictEqual(step.elapsed, 0);
  step.start();
  assert.strictEqual(step.status, 'running');
  clk.advance(3);
  step.update();
  assert.strictEqual(step.elapsed, 3);
  // still in first Inhale phase (box = 4-4-4-4)
  let cur = step.current();
  assert.strictEqual(cur.phase.label, 'Inhale');
  assert.strictEqual(cur.remaining, 1); // 4s phase, 3s in
  // boundary: at exactly elapsed 4 the Inhale ends and Hold begins
  clk.advance(1);
  step.update();
  assert.strictEqual(step.elapsed, 4);
  cur = step.current();
  assert.strictEqual(cur.phase.label, 'Hold');
  assert.strictEqual(cur.remaining, 4);
  assert.strictEqual(cur.round, 1);
});

test('stepper pause freezes elapsed', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('4-7-8', 1, clk); // total 19
  step.start();
  clk.advance(3);
  step.update();
  assert.strictEqual(step.elapsed, 3);
  step.pause();
  assert.strictEqual(step.status, 'paused');
  const before = step.elapsed;
  clk.advance(10);
  step.update(); // no change while paused
  assert.strictEqual(step.elapsed, before);
  assert.strictEqual(step.status, 'paused');
});

test('stepper resume continues from accumulated time', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('box', 1, clk); // total 16
  step.start();
  clk.advance(5);
  step.update();
  step.pause();
  clk.advance(7); // 7s wall clock while paused -> ignored
  step.update();
  assert.strictEqual(step.status, 'paused');
  step.start();
  clk.advance(2);
  step.update();
  // 5 active + 2 resumed = 7
  assert.strictEqual(step.elapsed, 7);
  assert.strictEqual(step.status, 'running');
});

test('stepper completes and flips status', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('box', 1, clk); // total 16
  step.start();
  clk.advance(16);
  step.update();
  assert.ok(step.isComplete());
  assert.strictEqual(step.status, 'complete');
  assert.strictEqual(step.elapsed, 16);
});

test('stepper reset returns to idle', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('box', 2, clk); // total 32
  step.start();
  clk.advance(20);
  step.update();
  assert.notStrictEqual(step.status, 'idle');
  step.reset();
  assert.strictEqual(step.status, 'idle');
  assert.strictEqual(step.elapsed, 0);
  // starting again begins fresh
  step.start();
  assert.strictEqual(step.elapsed, 0);
  step.pause();
  step.reset();
  assert.strictEqual(step.status, 'idle');
});

test('stepper progress fraction and round tracking', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('4-7-8', 3, clk); // total 57
  step.start();
  clk.advance(19); // exactly end of round 1 (cycle 19) -> start of round 2
  step.update();
  let p = step.progress();
  assert.strictEqual(p.round, 2);
  assert.ok(Math.abs(p.fraction - 19 / 57) < 1e-9);
  clk.advance(19); // elapsed 38 -> start of round 3
  step.update();
  p = step.progress();
  assert.strictEqual(p.round, 3);
  assert.ok(Math.abs(p.fraction - 38 / 57) < 1e-9);
  assert.strictEqual(p.roundTotal, 3);
});

test('stepper start is a no-op while running', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('box', 1, clk);
  step.start();
  const elapsedAfter = step.elapsed;
  step.start(); // no-op
  assert.strictEqual(step.status, 'running');
  assert.strictEqual(step.elapsed, elapsedAfter);
});

test('stepper start does not restart a completed session', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('box', 1, clk);
  step.start();
  clk.advance(16);
  step.update();
  assert.strictEqual(step.status, 'complete');
  step.start(); // should be ignored
  assert.strictEqual(step.status, 'complete');
  assert.strictEqual(step.elapsed, 16);
});

test('privacy note is present and non-medical', () => {
  assert.ok(typeof BC.PRIVACY_NOTE === 'string');
  assert.ok(BC.PRIVACY_NOTE.indexOf('medical') >= 0 || BC.PRIVACY_NOTE.indexOf('Medical') >= 0);
});


test('pause samples the clock between render ticks and resumes exactly', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('box', 1, clk).start();
  clk.advance(2.5);
  step.pause();
  assert.strictEqual(step.elapsed, 2.5);
  clk.advance(50);
  assert.strictEqual(step.current().remaining, 1.5);
  step.start();
  clk.advance(1.5);
  step.update();
  assert.strictEqual(step.current().phase.label, 'Hold');
});

test('pause at the session deadline completes instead of freezing stale time', () => {
  const clk = BC.manualClock(0);
  const step = BC.createStepper('box', 1, clk).start();
  clk.advance(99);
  step.pause();
  assert.strictEqual(step.status, 'complete');
  assert.strictEqual(step.elapsed, 16);
  assert.strictEqual(step.progress().fraction, 1);
});

test('inherited object names cannot select a non-pattern', () => {
  for (const key of ['constructor', 'toString', '__proto__']) {
    assert.strictEqual(BC.getPattern(key), BC.PATTERNS['4-7-8']);
    assert.strictEqual(BC.buildSession(key, 1).total, 19);
  }
});
