/**
 * Glass Breath Calm — core breathing + session logic.
 *
 * Pure module: no DOM, no timers, no WebAudio, no storage access.
 * Safe to `require('./app.js')` from Node tests. In a browser, exposes
 * the API on `window.BreathCalm` (UMD).
 *
 * Wellness guide, NOT a medical device. Audio/haptic cues are deferred to M2.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BreathCalm = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // --- Patterns -----------------------------------------------------------
  // Four guided-breathing patterns. Each cycle is a sequence of
  // { label, duration (seconds) } phases. Durations are whole seconds so
  // the countdown and the test assertions stay exact.
  var PATTERN_KEYS = ['4-7-8', 'box', 'resonant', 'extended'];

  var PATTERNS = {
    '4-7-8': {
      name: '4-7-8',
      phases: [
        { label: 'Inhale', duration: 4 },
        { label: 'Hold',   duration: 7 },
        { label: 'Exhale', duration: 8 }
      ]
    },
    'box': {
      name: 'Box',
      phases: [
        { label: 'Inhale', duration: 4 },
        { label: 'Hold',   duration: 4 },
        { label: 'Exhale', duration: 4 },
        { label: 'Hold',   duration: 4 }
      ]
    },
    'resonant': {
      name: 'Resonant',
      phases: [
        { label: 'Inhale', duration: 5 },
        { label: 'Hold',   duration: 5 },
        { label: 'Exhale', duration: 5 },
        { label: 'Hold',   duration: 5 }
      ]
    },
    'extended': {
      name: 'Extended Exhale',
      phases: [
        { label: 'Inhale', duration: 4 },
        { label: 'Hold',   duration: 4 },
        { label: 'Exhale', duration: 8 }
      ]
    }
  };

  function getPattern(key) {
    return Object.prototype.hasOwnProperty.call(PATTERNS, key) ? PATTERNS[key] : PATTERNS['4-7-8'];
  }

  function cycleDuration(pattern) {
    var phases = (pattern && pattern.phases) || [];
    var total = 0;
    for (var i = 0; i < phases.length; i++) total += phases[i].duration;
    return total;
  }

  // Clamp a positive integer-ish number of rounds. Defaults to 5.
  function clampRounds(rounds) {
    var r = parseInt(rounds, 10);
    if (isNaN(r) || r < 1) r = 1;
    if (r > 99) r = 99;
    return r;
  }

  // --- Formatting ---------------------------------------------------------
  // "05", "4:05", "60:00" — never negative; fractional seconds dropped.
  function formatSeconds(sec) {
    var n = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(n / 60);
    var s = n % 60;
    if (m > 0) {
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }
    return String(s).padStart(2, '0');
  }

  // Integer seconds of the current phase still to go (for the big number).
  function countdownNumber(remaining) {
    return Math.max(0, Math.ceil(Number(remaining) || 0));
  }

  // --- Session ------------------------------------------------------------
  // A session = `rounds` repetitions of a pattern's cycle. We materialise the
  // whole timeline into a flat phase list so the current phase is a pure
  // function of elapsed seconds (deterministic, easy to test).
  function flattenSession(pattern, rounds) {
    var phases = pattern.phases;
    var flat = [];
    var r, i;
    for (r = 0; r < rounds; r++) {
      for (i = 0; i < phases.length; i++) {
        flat.push({ round: r + 1, phase: phases[i], index: flat.length });
      }
    }
    return flat;
  }

  function totalSessionDuration(pattern, rounds) {
    return cycleDuration(pattern) * clampRounds(rounds);
  }

  function buildSession(patternKey, rounds) {
    var pattern = getPattern(patternKey);
    var r = clampRounds(rounds);
    var flat = flattenSession(pattern, r);
    return {
      pattern: pattern,
      patternKey: patternKey,
      rounds: r,
      phases: pattern.phases,
      cycleDuration: cycleDuration(pattern),
      flat: flat,
      total: totalSessionDuration(pattern, r)
    };
  }

  // Given materialised phases + elapsed seconds (+ total), return the live phase.
  // On the boundary between phases the *new* phase wins (so a 4s phase at
  // elapsed=4 jumps to the next phase). At/past the end the last phase is
  // reported with complete=true.
  function phaseAt(flat, elapsed, total) {
    if (!flat || flat.length === 0) return null;
    var e = Number(elapsed) || 0;
    var t = Number(total) || 0;
    if (e >= t) {
      var last = flat[flat.length - 1];
      return {
        index: flat.length - 1,
        round: last.round,
        phase: last.phase,
        elapsed: last.phase.duration,
        remaining: 0,
        complete: true
      };
    }
    var acc = 0;
    var i, p;
    for (i = 0; i < flat.length; i++) {
      p = flat[i].phase;
      if (e < acc + p.duration) {
        return {
          index: i,
          round: flat[i].round,
          phase: p,
          elapsed: e - acc,
          remaining: acc + p.duration - e,
          complete: false
        };
      }
      acc += p.duration;
    }
    // Numeric edge (e === t handled above) — fall back to last, complete.
    last = flat[flat.length - 1];
    return {
      index: flat.length - 1,
      round: last.round,
      phase: last.phase,
      elapsed: last.phase.duration,
      remaining: 0,
      complete: true
    };
  }

  // --- Runtime stepper ----------------------------------------------------
  // Holds mutable timing state. Time accounting across pause/resume uses an
  // injected clock so tests can drive time deterministically without sleeping.
  function defaultClock() {
    return { now: function () { return performance.now() / 1000; } };
  }

  // A clock you can advance by hand in tests. `startSeconds` is seconds.
  function manualClock(startSeconds) {
    var t = Number(startSeconds) || 0;
    return {
      now: function () { return t; },
      advance: function (secs) { t += Number(secs) || 0; return t; }
    };
  }

  function currentRound(elapsed, sess) {
    var acc = 0, i, p;
    for (i = 0; i < sess.flat.length; i++) {
      p = sess.flat[i].phase;
      if (elapsed < acc + p.duration) {
        return { current: sess.flat[i].round, total: sess.rounds };
      }
      acc += p.duration;
    }
    return { current: sess.rounds, total: sess.rounds };
  }

  function createStepper(patternKey, rounds, clock) {
    var session = buildSession(patternKey, rounds);
    var clk = clock || defaultClock();

    var accumulated = 0;   // seconds of active time before the current activeStart
    var activeStart = 0;    // clock seconds when the current active stretch began
    var active = false;     // true while an active (running) stretch is in progress
    var status = 'idle';
    var elapsed = 0;

    function sync() {
      if (active && status === 'running') {
        var e = accumulated + (clk.now() - activeStart);
        if (e < 0) e = 0;
        if (e > session.total) e = session.total;
        elapsed = e;
      }
    }

    function completeIfDone() {
      if (status === 'running' && elapsed >= session.total) {
        elapsed = session.total;
        status = 'complete';
      }
    }

    var api = {
      session: session,
      clock: clk,
      get status() { return status; },
      get elapsed() { return elapsed; },
      get rounds() { return session.rounds; },

      start: function () {
        if (status === 'complete') return api; // finished — ignore restart from start()
        if (status === 'running') return api;
        // idle or paused → begin a new active stretch
        activeStart = clk.now();
        active = true;
        status = 'running';
        sync();
        return api;
      },

      pause: function () {
        if (status !== 'running') return api;
        sync();
        completeIfDone();
        accumulated = elapsed;
        activeStart = 0;
        active = false;
        if (status !== 'complete') status = 'paused';
        return api;
      },

      reset: function () {
        accumulated = 0;
        activeStart = 0;
        active = false;
        elapsed = 0;
        status = 'idle';
        return api;
      },

      // Pull time from the clock into elapsed; flip to 'complete' if done.
      update: function () {
        sync();
        completeIfDone();
        return elapsed;
      },

      current: function () {
        sync();
        return phaseAt(session.flat, elapsed, session.total);
      },

      progress: function () {
        sync();
        var remaining = Math.max(0, session.total - elapsed);
        var fraction = session.total ? elapsed / session.total : 0;
        if (fraction > 1) fraction = 1;
        var rnd = currentRound(elapsed, session);
        return {
          elapsed: elapsed,
          remaining: remaining,
          fraction: fraction,
          round: rnd.current,
          roundTotal: rnd.total
        };
      },

      isComplete: function () {
        sync();
        return status === 'complete' || elapsed >= session.total;
      }
    };

    return api;
  }

  // A few module-level helpers kept for direct testing / external use.
  // --- M2: TTS/chime audio cues + reduced-motion HUD --------------------
  // Audio cues are browser-only (speechSynthesis / WebAudio); the cue
  // selection math below is pure so it is unit-testable via require().
  var CUE_LABELS = { Inhale: 'Breathe in', Hold: 'Hold it... slowly', Exhale: 'Slowly breathe out' };
  var CUE_BEEPS = { Inhale: 659, Hold: 440, Exhale: 523 };

  function cueForPhase(phaseLabel) {
    return { text: CUE_LABELS[phaseLabel] || '', beep: CUE_BEEPS[phaseLabel] || 0 };
  }

  // Cumulative seconds at which phase-boundary chimes fire (end of each phase).
  function chimeSchedule(pattern) {
    var phases = (pattern && pattern.phases) || [];
    var times = [];
    var acc = 0;
    for (var i = 0; i < phases.length; i++) {
      acc += Number(phases[i].duration) || 0;
      times.push(acc);
    }
    return times;
  }

  function prefersReducedMotion(mediaQuery) {
    try { return !!(mediaQuery && mediaQuery.matches); } catch (e) { return false; }
  }

  function reducedMotionClass(reduced) {
    return reduced ? 'reduce-motion' : '';
  }

  var PRIVACY_NOTE = 'Not a medical device. Wellness guide only, not medical advice. No data leaves your device.';

  return {
    PATTERN_KEYS: PATTERN_KEYS,
    PATTERNS: PATTERNS,
    getPattern: getPattern,
    cycleDuration: cycleDuration,
    clampRounds: clampRounds,
    formatSeconds: formatSeconds,
    countdownNumber: countdownNumber,
    flattenSession: flattenSession,
    totalSessionDuration: totalSessionDuration,
    buildSession: buildSession,
    phaseAt: phaseAt,
    defaultClock: defaultClock,
    manualClock: manualClock,
    createStepper: createStepper,
    cueForPhase: cueForPhase,
    chimeSchedule: chimeSchedule,
    prefersReducedMotion: prefersReducedMotion,
    reducedMotionClass: reducedMotionClass,
    PRIVACY_NOTE: PRIVACY_NOTE
  };
});
