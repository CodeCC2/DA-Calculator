// Score <-> damage conversion on a Deadly Assault HP curve.
// rates: [{hp, points}] in order; hp is the segment's share of boss HP (x/10000 of base HP),
// points is the HP Score that segment is worth. maxHp is the boss HP for the whole curve.
(function (root) {
  'use strict';

  function totalScoreCap(rates) { return rates.reduce((s, r) => s + Number(r.points || 0), 0); }
  function totalHpRate(rates) { return rates.reduce((s, r) => s + Number(r.hp || 0), 0); }

  // Same walk as the calculator: full segments first, linear inside the last one.
  function damageFromScore(score, rates, maxHp) {
    const cap = totalScoreCap(rates);
    const total = totalHpRate(rates);
    const clamped = Math.max(0, Math.min(Number(score) || 0, cap));
    let remaining = clamped;
    let consumed = 0;
    let partial = false;
    let segmentIndex = -1;
    for (let i = 0; i < rates.length; i++) {
      const pts = Number(rates[i].points || 0);
      const hp = Number(rates[i].hp || 0);
      if (pts <= 0) { consumed += hp; continue; }
      if (remaining >= pts) { consumed += hp; remaining -= pts; continue; }
      if (remaining > 0) {
        consumed += hp * (remaining / pts);
        partial = true;
        segmentIndex = i;
      }
      break;
    }
    const fraction = total ? consumed / total : 0;
    return { score: clamped, cap, overCap: Number(score) > cap, fraction, damage: maxHp * fraction, partial, segmentIndex };
  }

  // Inverse: how much HP Score a given amount of damage is worth on this curve.
  function scoreFromDamage(damage, rates, maxHp) {
    const cap = totalScoreCap(rates);
    const total = totalHpRate(rates);
    let remaining = Math.max(0, Number(damage) || 0);
    let score = 0;
    let partial = false;
    let segmentIndex = -1;
    if (!(maxHp > 0) || !total) return { score: 0, cap, capped: false, overflow: 0, partial, segmentIndex };
    for (let i = 0; i < rates.length; i++) {
      const pts = Number(rates[i].points || 0);
      const segDamage = maxHp * Number(rates[i].hp || 0) / total;
      if (remaining >= segDamage) { score += pts; remaining -= segDamage; continue; }
      if (remaining > 0 && segDamage > 0) {
        score += pts * (remaining / segDamage);
        partial = true;
        segmentIndex = i;
        remaining = 0;
      }
      break;
    }
    const overflow = remaining > 1e-6 ? remaining : 0; // damage left after the boss is dead
    return { score, cap, capped: overflow > 0 || score >= cap, overflow, partial, segmentIndex };
  }

  const api = { totalScoreCap, totalHpRate, damageFromScore, scoreFromDamage };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.DAScoreMath = api;
})(typeof window !== 'undefined' ? window : globalThis);
