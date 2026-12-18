// The Ashen Lord's brain: a readable, greedy-but-not-stupid card player.
// It announces an intent at the start of your turn (so you can plan around it),
// hunts lethal, mends when hurt, guards when you look dangerous, and chains
// same-suit Resonance when the table offers it.

import { cardById } from './cards.js';
import { resonanceBonus } from './duel.js';

function effectAmount(card, kind) {
  return card.effects.filter((e) => e.kind === kind).reduce((sum, e) => sum + e.amount, 0);
}

export function cardThreat(card) {
  return effectAmount(card, 'damage') + effectAmount(card, 'drain') + effectAmount(card, 'burn');
}

export function cardGuard(card) {
  return effectAmount(card, 'shield') + effectAmount(card, 'heal') + effectAmount(card, 'counter');
}

// Score one candidate play from the Lord's seat. Higher is played sooner.
export function scorePlay(duel, card) {
  const lord = duel.lord;
  const you = duel.player;
  const harm = cardThreat(card) + duel.lordBonus + resonanceBonus(duel, card);
  const guard = cardGuard(card);
  const draw = effectAmount(card, 'draw');
  const hurt = lord.maxHealth - lord.health;
  const youCanKillSoon = you.health + you.shield <= 9;

  let score = harm * 3 + guard * 1.6 + draw * 2.2 - card.cost * 0.7;
  if (harm >= you.health + you.shield && harm > 0) score += 100; // lethal: take it
  if (youCanKillSoon && harm > 0) score += 14;                    // press a wounded foe
  if (hurt >= 8 && effectAmount(card, 'heal') > 0) score += 16;   // mend real wounds
  if (hurt < 3 && effectAmount(card, 'heal') > 0) score -= 10;    // don't waste healing
  if (lord.shield === 0 && effectAmount(card, 'shield') > 0) score += 5;
  if (you.burn === 0 && effectAmount(card, 'burn') > 0) score += 4; // light the fuse early
  if (duel.chainSuit === card.suit) score += 6;                     // keep the Resonance singing
  if (card.cost === 0) score += 3;                                  // free is free
  return score;
}

// Pick the Lord's next play, or -1 to pass. Called repeatedly by main.js so
// each play can animate before the next decision (energy/hand change each time).
export function chooseLordPlay(duel) {
  const lord = duel.lord;
  let bestIndex = -1;
  let bestScore = 1.5; // below this, the Lord holds the card for a better round
  lord.hand.forEach((id, index) => {
    const card = cardById(id);
    if (card.cost > lord.energy) return;
    const score = scorePlay(duel, card);
    if (score > bestScore) { bestScore = score; bestIndex = index; }
  });
  // Holding everything while sitting on a full hand is never right.
  if (bestIndex === -1 && lord.hand.length >= 7) {
    const affordable = lord.hand.findIndex((id) => cardById(id).cost <= lord.energy);
    if (affordable !== -1) bestIndex = affordable;
  }
  return bestIndex;
}

// The telegraphed intent shown during the player's turn: honest about the
// shape of the coming turn without naming the exact cards.
export function lordIntent(duel) {
  const lord = duel.lord;
  const you = duel.player;
  const energyCap = Math.min(8, 2 + duel.round);
  const affordable = lord.hand.map(cardById).filter((c) => c.cost <= energyCap);
  // Estimate only what one turn's Ember can actually pay for: greedily take
  // the most threatening cards first, so the telegraph never cries wolf.
  let budget = energyCap;
  let totalHarm = 0;
  for (const card of [...affordable].sort((a, b) => cardThreat(b) - cardThreat(a))) {
    if (card.cost <= budget && cardThreat(card) > 0) { budget -= card.cost; totalHarm += cardThreat(card); }
  }
  const totalGuard = affordable.reduce((sum, c) => sum + cardGuard(c), 0);
  const hurt = lord.maxHealth - lord.health;

  if (totalHarm >= you.health + you.shield && totalHarm > 0) {
    return { icon: '☠️', label: 'Intent: EXECUTION', detail: 'The Lord smells lethal. Shield up or heal — now.' };
  }
  if (hurt >= 9 && affordable.some((c) => effectAmount(c, 'heal') > 0)) {
    return { icon: '🌿', label: 'Intent: MEND', detail: 'Wounded, the Lord will try to heal this turn.' };
  }
  if (totalHarm >= 8) {
    return { icon: '⚔️', label: 'Intent: ASSAULT', detail: `A heavy hand — roughly ${totalHarm} harm is coming.` };
  }
  if (totalGuard >= 7) {
    return { icon: '🛡️', label: 'Intent: FORTIFY', detail: 'The Lord plans to wall up behind shield and thorns.' };
  }
  if (affordable.some((c) => effectAmount(c, 'burn') > 0) && you.burn === 0) {
    return { icon: '🔥', label: 'Intent: IGNITE', detail: 'Expect burn: damage that keeps ticking each round.' };
  }
  if (affordable.some((c) => effectAmount(c, 'draw') > 0)) {
    return { icon: '🌊', label: 'Intent: GATHER', detail: 'The Lord is drawing toward something bigger.' };
  }
  return { icon: '👁️', label: 'Intent: WATCHFUL', detail: 'A quiet hand. Strike while the court holds its breath.' };
}

export function lordTaunt(duel) {
  const you = duel.player;
  const lord = duel.lord;
  if (duel.winner === 'lord') return '“Another ember for my hearth.”';
  if (duel.winner === 'player') return '“Impossible… the court… applauds you.”';
  if (lord.health <= 6) return '“You dare singe the Ashen Lord?”';
  if (you.health <= 6) return '“Kneel, and I shall make it quick.”';
  if (duel.round >= 8) return '“The candles burn low, Emberhand.”';
  if (duel.chainCount >= 3) return '“Such resonance… noted.”';
  return '“Play, then. The court is watching.”';
}
