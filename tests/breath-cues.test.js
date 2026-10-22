// Glass Breath Calm — M2 audio cue / reduced-motion tests (node --test).
// Run from the app dir: node --test tests/breath-cues.test.js
const assert = require('assert');
const test = require('node:test');
const BC = require('../app.js'); // BreathCalm UMD

test('module exports M2 cue surface', () => {
  ['cueForPhase', 'chimeSchedule', 'prefersReducedMotion', 'reducedMotionClass'].forEach(function (k) {
    assert.strictEqual(typeof BC[k], 'function', 'missing ' + k);
  });
});

test('cueForPhase returns TTS text + beep frequency', () => {
  assert.deepStrictEqual(BC.cueForPhase('Inhale'), { text: 'Breathe in', beep: 659 });
  assert.deepStrictEqual(BC.cueForPhase('Hold'), { text: 'Hold it... slowly', beep: 440 });
  assert.deepStrictEqual(BC.cueForPhase('Exhale'), { text: 'Slowly breathe out', beep: 523 });
  assert.deepStrictEqual(BC.cueForPhase('Unknown'), { text: '', beep: 0 });
});

test('chimeSchedule returns phase-boundary cumulative seconds', () => {
  assert.deepStrictEqual(BC.chimeSchedule(BC.getPattern('box')), [4, 8, 12, 16]);
  assert.deepStrictEqual(BC.chimeSchedule(BC.getPattern('4-7-8')), [4, 11, 19]);
  assert.deepStrictEqual(BC.chimeSchedule(BC.getPattern('resonant')), [5, 10, 15, 20]);
  assert.deepStrictEqual(BC.chimeSchedule(null), []);
  assert.deepStrictEqual(BC.chimeSchedule({ phases: [] }), []);
});

test('prefersReducedMotion parses a MediaQueryList', () => {
  assert.strictEqual(BC.prefersReducedMotion({ matches: true }), true);
  assert.strictEqual(BC.prefersReducedMotion({ matches: false }), false);
  assert.strictEqual(BC.prefersReducedMotion(null), false);
  assert.strictEqual(BC.prefersReducedMotion(undefined), false);
});

test('reducedMotionClass returns CSS class name', () => {
  assert.strictEqual(BC.reducedMotionClass(true), 'reduce-motion');
  assert.strictEqual(BC.reducedMotionClass(false), '');
});
