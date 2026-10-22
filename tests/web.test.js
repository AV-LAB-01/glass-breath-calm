'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base = path.join(__dirname, '..');

function loadPage(page, saved, blocked = false) {
  const html = fs.readFileSync(path.join(base, page), 'utf8');
  const elements = {};
  for (const [, id] of html.matchAll(/id="([^"]+)"/g)) {
    elements[id] = { textContent: '', style: {}, attrs: {}, handlers: {},
      classList: { add() {}, remove() {} },
      setAttribute(k, v) { this.attrs[k] = v; },
      addEventListener(k, fn) { this.handlers[k] = fn; } };
  }
  let time = 0, serial = 0;
  const intervals = new Map();
  const spoken = [];
  let cancelled = 0;
  const context = {
    document: { getElementById: id => elements[id], documentElement: { classList: { add() {} } }, addEventListener() {} },
    navigator: {}, performance: { now: () => time * 1000 },
    setInterval(fn, ms) { const id = ++serial; intervals.set(id, { fn, ms }); return id; },
    clearInterval(id) { intervals.delete(id); },
    SpeechSynthesisUtterance: function (text) { this.text = text; },
    speechSynthesis: { cancel() { cancelled++; }, speak(u) { spoken.push(u.text); } },
    BroadcastChannel: function () { if (blocked) throw new Error('blocked'); },
    matchMedia: () => ({ matches: false })
  };
  Object.defineProperty(context, 'localStorage', { get() {
    if (blocked) throw new Error('blocked');
    return { getItem: () => saved, setItem() {} };
  } });
  context.window = context;
  context.self = context;
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(base, 'app.js'), 'utf8'), context);
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(script, context);
  return { elements, spoken, get cancelled() { return cancelled; },
    click(id) { assert.equal(typeof elements[id].handlers.click, 'function'); elements[id].handlers.click(); },
    advance(seconds) { time += seconds; for (const tick of [...intervals.values()]) if (tick.ms === 120) tick.fn(); },
    get ticking() { return [...intervals.values()].some(tick => tick.ms === 120); } };
}

for (const page of ['index.html', 'demo.html']) {
  test(page + ' starts, pauses, resumes, completes and restarts without sensors', () => {
    const ui = loadPage(page);
    assert.equal(ui.elements.phaseLabel.textContent, '4-7-8');
    ui.click('startBtn');
    assert.equal(ui.elements.startBtn.textContent, 'PAUSE');
    assert.equal(ui.elements.breathCount.textContent, 4);
    assert.equal(ui.spoken.at(-1), 'Breathe in');
    ui.advance(0.1);
    assert.equal(ui.elements.breathCount.textContent, 4);
    ui.click('startBtn');
    const frozen = ui.elements.breathCount.textContent;
    ui.advance(20);
    assert.equal(ui.elements.breathCount.textContent, frozen);
    assert.equal(ui.ticking, false);
    ui.click('startBtn');
    ui.advance(95);
    assert.equal(ui.elements.phaseLabel.textContent, 'Done');
    assert.equal(ui.elements.startBtn.textContent, 'START');
    assert.equal(ui.elements.progressBar.style.width, '100%');
    assert.equal(ui.ticking, false);
    ui.click('startBtn');
    assert.equal(ui.elements.breathCount.textContent, 4);
    assert.equal(ui.spoken.at(-1), 'Breathe in');
    ui.click('resetBtn');
    assert.equal(ui.ticking, false);
    assert.ok(ui.cancelled > 0);
  });

  test(page + ' changing settings resets the previous session', () => {
    const ui = loadPage(page);
    ui.click('startBtn');
    ui.advance(5);
    ui.click('pat-box');
    assert.equal(ui.ticking, false);
    assert.equal(ui.elements.phaseLabel.textContent, 'Box');
    assert.equal(ui.elements['pat-box'].attrs['aria-pressed'], true);
    ui.click('startBtn');
    assert.equal(ui.elements.phaseLabel.textContent, 'Inhale');
    ui.click('roundsInc');
    assert.equal(ui.elements.roundsVal.textContent, 6);
    assert.equal(ui.ticking, false);
    assert.match(ui.elements.roundLine.textContent, /of 6$/);
  });

  test(page + ' tolerates corrupt or denied storage and unavailable broadcast channels', () => {
    for (const saved of ['broken', '{"pattern":"constructor","rounds":"5"}', '{"rounds":1000}']) {
      const ui = loadPage(page, saved);
      ui.click('roundsInc');
      assert.ok(ui.elements.roundsVal.textContent >= 1 && ui.elements.roundsVal.textContent <= 99);
      ui.click('startBtn');
      assert.equal(ui.elements.phaseLabel.textContent, 'Inhale');
    }
    const blocked = loadPage(page, null, true);
    blocked.click('startBtn');
    assert.equal(blocked.elements.startBtn.textContent, 'PAUSE');
  });
}

test('demo matches the application, uses a phone viewport and relative local assets', () => {
  const html = fs.readFileSync(path.join(base, 'demo.html'), 'utf8');
  assert.equal(html, fs.readFileSync(path.join(base, 'index.html'), 'utf8'));
  assert.match(html, /width=device-width/);
  assert.doesNotMatch(html, /user-scalable=no/);
  for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    assert.ok(!ref.startsWith('/'));
    assert.ok(fs.existsSync(path.join(base, ref)), ref);
  }
  const css = fs.readFileSync(path.join(base, 'styles.css'), 'utf8');
  assert.match(css, /width: 100%/);
  assert.doesNotMatch(css, /(?:^|[;{])\s*width: 600px;/);
  const manifest = JSON.parse(fs.readFileSync(path.join(base, 'manifest.json'), 'utf8'));
  assert.equal(manifest.start_url, './index.html');
  assert.equal(manifest.scope, './');
});

test('service worker precaches relative existing files and ignores requests outside its scope', async () => {
  const listeners = {};
  const scope = 'https://example.invalid/nested/breath/';
  let assets;
  const worker = { registration: { scope }, addEventListener(k, fn) { listeners[k] = fn; }, skipWaiting() {}, clients: { claim() {} } };
  vm.runInNewContext(fs.readFileSync(path.join(base, 'sw.js'), 'utf8'), {
    self: worker, caches: { open: async () => ({ addAll: async list => { assets = list; }, match: async () => 'cached' }) },
    fetch() { throw new Error('Cached requests should stay offline'); }
  });
  let installed;
  listeners.install({ waitUntil(p) { installed = p; } });
  await installed;
  for (const ref of assets) {
    assert.ok(ref.startsWith('./'));
    assert.ok(fs.existsSync(path.join(base, ref)));
  }
  let response;
  listeners.fetch({ request: { method: 'GET', url: scope + 'demo.html' }, respondWith(p) { response = p; } });
  assert.equal(await response, 'cached');
  listeners.fetch({ request: { method: 'GET', url: 'https://example.invalid/other/' }, respondWith() { assert.fail('Intercepted another app'); } });
});
