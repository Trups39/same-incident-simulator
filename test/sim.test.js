// Checks the behaviours the demo and video rely on.
const test = require('node:test');
const assert = require('node:assert');
const { RESULTS } = require('../sim.js');
const R = (s, e) => RESULTS[s][e];

test('black van, blue door: my design links every pair; fixed rules miss the moving car', () => {
  assert.strictEqual(R('van', 'hybrid').fn, 0);
  assert.strictEqual(R('van', 'hybrid').fp, 0);
  assert.strictEqual(R('van', 'prox').tp, 0);
});

test('black van: the earlier AVA report is suggested for a person, not auto-linked', () => {
  assert.strictEqual(R('van', 'hybrid').dec.a1.action, 'suggest');
});

test('black van: Unit 12 searching for a van triggers a verify alert', () => {
  assert.ok(R('van', 'hybrid').interrupts.some(i => i.fact === 'f_stale'));
});

test('decoy: place-and-time rule merges the medical call into the robbery; my design does not', () => {
  assert.ok(R('decoy', 'prox').fp > 0);
  assert.strictEqual(R('decoy', 'hybrid').fp, 0);
  assert.strictEqual(R('decoy', 'hybrid').dec.d1.action, 'new');
  assert.strictEqual(R('decoy', 'prox').facts.find(f => f.id === 'f_med').delay, 240);
});

test('east or west: only my design flags the CAD address mismatch at once', () => {
  assert.strictEqual(R('eastwest', 'hybrid').facts.find(f => f.id === 'f_mismatch').delay, 0);
  assert.strictEqual(R('eastwest', 'prox').facts.find(f => f.id === 'f_mismatch').delay, 300);
});

test('second look: a provisional link is withdrawn and a correction is sent', () => {
  const H = R('second', 'hybrid');
  assert.strictEqual(H.dec.g1.withdrawnAt, 240);
  assert.ok(H.interrupts.some(i => i.kind === 'corr'));
  assert.strictEqual(H.fp, 0);
});

test('storm: re-alerting on every repeat buries alerts; my design interrupts twice', () => {
  assert.strictEqual(R('storm', 'prox').interrupts.length, 14);
  assert.strictEqual(R('storm', 'hybrid').interrupts.length, 2);
  assert.strictEqual(R('storm', 'hybrid').facts.find(f => f.id === 'f_trap').delay, 0);
});

test('storm: my design honestly misses the 5th St caller', () => {
  assert.strictEqual(R('storm', 'hybrid').facts.find(f => f.id === 'f_low').delay, 180);
});

test('strategies: fully automatic makes wrong links; person-confirms-all makes none', () => {
  const sum = (e, k) => Object.keys(RESULTS).reduce((a, s) => a + RESULTS[s][e][k], 0);
  assert.ok(sum('hybridA', 'fp') > 0);
  assert.strictEqual(sum('hybridH', 'fp'), 0);
  assert.strictEqual(sum('hybrid', 'fp'), 0);
});
