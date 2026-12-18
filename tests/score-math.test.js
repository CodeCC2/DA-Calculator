// Run: node tests/score-math.test.js
const assert = require('assert');
const { damageFromScore, scoreFromDamage, totalScoreCap } = require('../score-math.js');

// Same standard 60k curve as FALLBACK_RATES in app.js.
const RATES = [
  ...Array.from({ length: 4 }, () => ({ hp: 1200, points: 1000 })),
  ...Array.from({ length: 4 }, () => ({ hp: 1700, points: 1200 })),
  ...Array.from({ length: 4 }, () => ({ hp: 2200, points: 1800 })),
  ...Array.from({ length: 4 }, () => ({ hp: 2500, points: 2400 })),
  ...Array.from({ length: 4 }, () => ({ hp: 3000, points: 2600 })),
  ...Array.from({ length: 3 }, () => ({ hp: 5000, points: 2600 })),
  ...Array.from({ length: 6 }, () => ({ hp: 5000, points: 2700 })),
];
const near = (a, b, eps = 0.01) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

assert.strictEqual(totalScoreCap(RATES), 60000);

// Boss A: 874M HP -> 10,000 damage per curve unit (curve total 87,400 units).
const A = 874e6, B = A * 1.1;

// Hand-worked: 50,000 = 43,800 + 2 x 2,700 + 800/2,700 of the next segment.
// Units = 57,400 + 10,000 + 5,000 x 800/2,700 = 68,881.48 -> 688,814,815 damage.
const d = damageFromScore(50000, RATES, A);
near(d.damage, 688814814.81, 1);
assert.ok(d.partial);

// Same damage on a boss with 10% more HP (11,000 per unit): 62,619.53 units
// = 57,400 + 5,000 (one 2,700 segment) + 219.53/5,000 of the next -> 46,618.55.
const s = scoreFromDamage(d.damage, RATES, B);
near(s.score, 46618.55, 0.05);
assert.ok(!s.capped);

// Round trip on the same curve gives the same score everywhere.
for (const score of [0, 1, 999, 1000, 4000, 25600, 43800, 50000, 59999, 60000]) {
  near(scoreFromDamage(damageFromScore(score, RATES, A).damage, RATES, A).score, score, 1e-6);
}

// Not a straight % ratio: 50,000 / 1.1 would give 45,454.55, the curve gives 46,618.55.
assert.ok(Math.abs(s.score - 50000 / 1.1) > 1000);

// Damage beyond the boss's HP caps at 60,000 and reports the extra.
const over = scoreFromDamage(1e9, RATES, A);
assert.strictEqual(over.score, 60000);
assert.ok(over.capped);
near(over.overflow, 1e9 - A, 1);

// Score above the cap is clamped and flagged.
const big = damageFromScore(62000, RATES, A);
assert.strictEqual(big.score, 60000);
assert.ok(big.overCap);
near(big.damage, A, 1e-3);

console.log('score-math: all checks passed');
