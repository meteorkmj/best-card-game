// Emberhand duel state machine: turns, Ember energy, shield/burn/counter,
// same-suit Resonance chains, and win/loss. Pure logic — no DOM, no timers.
// The UI (main.js) drives it and opponent.js decides the Ashen Lord's plays.

import { buildDeckRecipe, cardById } from './cards.js';

export const MAX_HEALTH = 24;
export const HAND_LIMIT = 7;
export const OPENING_HAND = 5;
export const MAX_ENERGY = 8;

export const DIFFICULTIES = {
  novice: { id: 'novice', name: 'Novice', lordHealth: 20, lordBonus: 0, blurb: 'The Lord toys with you. 20 health.' },
  adept:  { id: 'adept',  name: 'Adept',  lordHealth: 24, lordBonus: 0, blurb: 'A fair duel at the Ashen Court. 24 health.' },
  lord:   { id: 'lord',   name: 'Ashen Lord', lordHealth: 28, lordBonus: 1, blurb: '28 health, and every blow lands +1 harder.' },
};

// Small deterministic PRNG so ?seed= screenshots and tests replay exactly.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function shuffleWith(deck, rng) {
  const out = [...deck];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeDuelist(name, health) {
  return {
    name,
    health,
    maxHealth: health,
    shield: 0,
    burn: 0,       // ticks for this much at the start of the owner's turn, then fades by 1
    counter: 0,    // reflects this much harm back at an attacker, once per hit, until own turn
    energy: 0,
    maxEnergy: 0,
    deck: [],
    hand: [],      // card ids
    discard: [],
    field: [],     // card ids played most recently, shown on the table (max 4 kept)
  };
}

export function createDuel({ seed = 1, difficulty = 'adept' } = {}) {
  const rng = makeRng(seed);
  const level = DIFFICULTIES[difficulty] ?? DIFFICULTIES.adept;
  const duel = {
    seed,
    difficulty: level.id,
    lordBonus: level.lordBonus,
    round: 1,
    phase: 'player', // 'player' | 'lord' | 'over'
    winner: null,    // 'player' | 'lord'
    chainSuit: null, // suit of the last card the active duelist played this turn
    chainCount: 0,   // Resonance chain length this turn
    log: [],
    stats: { played: 0, damageDealt: 0, bestChain: 0, turnsTaken: 0 },
    player: makeDuelist('You — Emberhand', MAX_HEALTH),
    lord: makeDuelist('The Ashen Lord', level.lordHealth),
    rng,
  };
  duel.player.deck = shuffleWith(buildDeckRecipe(), rng);
  duel.lord.deck = shuffleWith(buildDeckRecipe(), rng);
  drawCards(duel, duel.player, OPENING_HAND);
  drawCards(duel, duel.lord, OPENING_HAND);
  beginTurn(duel, duel.player, { opening: true });
  logLine(duel, `Round 1 — the court falls silent. Your move, Emberhand.`);
  return duel;
}

export function logLine(duel, text, tone = 'plain') {
  duel.log.push({ text, tone });
  if (duel.log.length > 40) duel.log.splice(0, duel.log.length - 40);
}

export function drawCards(duel, who, count) {
  let drawn = 0;
  for (let i = 0; i < count; i++) {
    if (who.hand.length >= HAND_LIMIT) break;
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = shuffleWith(who.discard, duel.rng);
      who.discard = [];
      logLine(duel, `${shortName(who)} reshuffles the discard into a fresh deck.`, 'system');
    }
    who.hand.push(who.deck.pop());
    drawn++;
  }
  return drawn;
}

export function shortName(who) {
  return who.name.startsWith('You') ? 'You' : 'The Lord';
}

export function foeOf(duel, who) {
  return who === duel.player ? duel.lord : duel.player;
}

export function energyForRound(round) {
  return Math.min(MAX_ENERGY, 2 + round); // round 1 -> 3 Ember, growing to 8
}

// Start-of-turn upkeep: burn ticks, counter fades, energy refills, draw one.
export function beginTurn(duel, who, { opening = false } = {}) {
  duel.chainSuit = null;
  duel.chainCount = 0;
  who.counter = 0;
  who.maxEnergy = energyForRound(duel.round);
  who.energy = who.maxEnergy;
  if (who.burn > 0) {
    const tick = who.burn;
    who.burn = Math.max(0, who.burn - 1);
    applyHarm(duel, who, tick, { source: 'burn' });
    logLine(duel, `🔥 Burn sears ${shortName(who).toLowerCase()} for ${tick}.`, 'burn');
    if (duel.phase === 'over') return;
  }
  if (!opening) drawCards(duel, who, 1);
}

export function canAfford(who, card) {
  return who.energy >= card.cost;
}

export function playableIndexes(duel, who) {
  return who.hand
    .map((id, index) => ({ id, index }))
    .filter(({ id }) => canAfford(who, cardById(id)))
    .map(({ index }) => index);
}

// Resonance: chaining the same suit in one turn empowers the next card by +2
// on its first numeric effect. Returns the bonus that would apply right now.
export function resonanceBonus(duel, card) {
  return duel.chainSuit === card.suit && duel.chainCount >= 1 ? 2 : 0;
}

// Play hand[index] for `who`. Returns an event list the UI animates:
// {type:'damage'|'shield'|'heal'|'burn'|'draw'|'counter'|'energy'|'drain'|'reflect', target, amount, card}
export function playCard(duel, who, handIndex) {
  if (duel.phase === 'over') return [];
  const cardId = who.hand[handIndex];
  if (!cardId) return [];
  const card = cardById(cardId);
  if (!canAfford(who, card)) return [];

  const foe = foeOf(duel, who);
  const bonus = resonanceBonus(duel, card);
  who.energy -= card.cost;
  who.hand.splice(handIndex, 1);
  who.field.push(cardId);
  // Only cards pushed off the table enter the discard, so a reshuffle can
  // never deal a second copy of a card still lying face-up on the field.
  if (who.field.length > 4) who.discard.push(who.field.shift());

  if (duel.chainSuit === card.suit) duel.chainCount += 1;
  else { duel.chainSuit = card.suit; duel.chainCount = 1; }
  if (who === duel.player) {
    duel.stats.played += 1;
    duel.stats.bestChain = Math.max(duel.stats.bestChain, duel.chainCount);
  }

  const events = [{ type: 'play', target: who === duel.player ? 'player' : 'lord', amount: card.cost, card }];
  let bonusSpent = false;
  for (const effect of card.effects) {
    let amount = effect.amount;
    if (bonus > 0 && !bonusSpent && ['damage', 'shield', 'heal', 'burn', 'drain'].includes(effect.kind)) {
      amount += bonus;
      bonusSpent = true;
      events.push({ type: 'resonance', target: who === duel.player ? 'player' : 'lord', amount: bonus, card });
    }
    if (who === duel.lord && effect.kind === 'damage') amount += duel.lordBonus;
    events.push(...resolveEffect(duel, who, foe, effect.kind, amount, card));
    if (duel.phase === 'over') break;
  }

  const chainNote = duel.chainCount >= 2 ? ` (Resonance ×${duel.chainCount})` : '';
  logLine(duel, `${shortName(who)} play${who === duel.player ? '' : 's'} ${card.name}${chainNote}.`,
    who === duel.player ? 'player' : 'lord');
  return events;
}

function resolveEffect(duel, who, foe, kind, amount, card) {
  const side = (duelist) => (duelist === duel.player ? 'player' : 'lord');
  switch (kind) {
    case 'damage': {
      const dealt = applyHarm(duel, foe, amount, { source: 'card' });
      if (who === duel.player) duel.stats.damageDealt += dealt;
      const events = [{ type: 'damage', target: side(foe), amount: dealt, card }];
      if (foe.counter > 0 && duel.phase !== 'over') {
        const reflected = applyHarm(duel, who, foe.counter, { source: 'counter' });
        events.push({ type: 'reflect', target: side(who), amount: reflected, card });
        logLine(duel, `🌿 Thorns answer: ${reflected} harm reflected.`, 'system');
      }
      return events;
    }
    case 'drain': {
      const dealt = applyHarm(duel, foe, amount, { source: 'card' });
      const healed = applyHeal(who, dealt);
      if (who === duel.player) duel.stats.damageDealt += dealt;
      return [
        { type: 'damage', target: side(foe), amount: dealt, card },
        { type: 'heal', target: side(who), amount: healed, card },
      ];
    }
    case 'shield':
      who.shield += amount;
      return [{ type: 'shield', target: side(who), amount, card }];
    case 'burn':
      foe.burn += amount;
      return [{ type: 'burn', target: side(foe), amount, card }];
    case 'heal':
      return [{ type: 'heal', target: side(who), amount: applyHeal(who, amount), card }];
    case 'draw': {
      const drawn = drawCards(duel, who, amount);
      return [{ type: 'draw', target: side(who), amount: drawn, card }];
    }
    case 'counter':
      who.counter = Math.max(who.counter, amount);
      return [{ type: 'counter', target: side(who), amount, card }];
    case 'energy':
      who.energy += amount;
      return [{ type: 'energy', target: side(who), amount, card }];
    default:
      return [];
  }
}

// Shield soaks first; health never drops below zero. Returns health actually lost.
export function applyHarm(duel, who, amount, { source = 'card' } = {}) {
  let remaining = amount;
  if (source !== 'burn' && who.shield > 0) {
    const soaked = Math.min(who.shield, remaining);
    who.shield -= soaked;
    remaining -= soaked;
  }
  const lost = Math.min(who.health, remaining);
  who.health -= lost;
  if (who.health <= 0 && duel.phase !== 'over') {
    duel.phase = 'over';
    duel.winner = who === duel.player ? 'lord' : 'player';
    logLine(duel, duel.winner === 'player'
      ? '👑 The Ashen Lord bows. The court is yours!'
      : '🕯️ Your ember gutters out. The court keeps its lord.', 'system');
  }
  return lost;
}

export function applyHeal(who, amount) {
  const healed = Math.min(who.maxHealth - who.health, amount);
  who.health += healed;
  return healed;
}

// Hand the turn over. Player -> Lord (same round); Lord -> next round, player.
export function endTurn(duel) {
  if (duel.phase === 'over') return;
  if (duel.phase === 'player') {
    duel.stats.turnsTaken += 1;
    duel.phase = 'lord';
    beginTurn(duel, duel.lord);
    if (duel.phase !== 'over') logLine(duel, '— The Ashen Lord considers the table…', 'lord');
  } else {
    duel.round += 1;
    duel.phase = 'player';
    beginTurn(duel, duel.player);
    if (duel.phase !== 'over') logLine(duel, `Round ${duel.round} — your move.`, 'system');
  }
}

export function isPlayerTurn(duel) {
  return duel.phase === 'player';
}

export function healthFraction(who) {
  return Math.max(0, who.health) / who.maxHealth;
}
