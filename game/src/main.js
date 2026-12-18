// Emberhand entry point: owns app state, animates the Lord's turn play by
// play, turns duel events into floating numbers / shakes / sounds, persists
// the win streak, and stages deterministic ?shot= scenes for screenshots.

import { cardById } from './cards.js';
import { createDuel, endTurn, logLine, playCard } from './duel.js';
import { chooseLordPlay } from './opponent.js';
import { renderApp } from './render.js';
import { bindInput } from './input.js';
import {
  isMuted, playBurnSound, playCardSound, playDefeatDirge, playDeniedSound,
  playDrawSound, playHealSound, playHitSound, playResonanceSound,
  playShieldSound, playTurnSound, playVictoryFanfare, setMuted,
} from './audio.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');
const baseSeed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9) + 1;

const state = {
  screen: 'title', // 'title' | 'duel' | 'over'
  duel: null,
  difficulty: 'adept',
  selected: -1,
  busy: false,
  helpOpen: false,
  muted: false,
  message: 'Choose a difficulty, then begin.',
  floaters: [],
  shakeSide: null,
  lastPlayed: null,
  wins: 0,
  losses: 0,
  streak: 0,
  duelCount: 0,
  recorded: false,
  token: 0, // invalidates pending Lord-turn timers after a restart
};

let floaterSeq = 0;

function loadRecord() {
  try {
    const saved = JSON.parse(localStorage.getItem('emberhand-record') || 'null');
    if (saved) { state.wins = saved.wins | 0; state.losses = saved.losses | 0; state.streak = saved.streak | 0; }
  } catch { /* private mode: play without a record */ }
}

function saveRecord() {
  try {
    localStorage.setItem('emberhand-record', JSON.stringify(
      { wins: state.wins, losses: state.losses, streak: state.streak }));
  } catch { /* ignore */ }
}

function draw() {
  renderApp(root, state);
}

function addFloater(side, text, kind) {
  const id = ++floaterSeq;
  state.floaters.push({ id, side, text, kind, drift: (id % 5 - 2) * 26 });
  if (!shotMode) {
    setTimeout(() => {
      state.floaters = state.floaters.filter((f) => f.id !== id);
      draw();
    }, 1250);
  }
}

// Translate duel events into juice: numbers, shakes and sounds.
function presentEvents(events, actorSide) {
  for (const event of events) {
    if (event.type === 'play') {
      state.lastPlayed = { side: actorSide, cardId: event.card.id };
      playCardSound(event.card.suit);
    } else if (event.type === 'damage' || event.type === 'reflect') {
      if (event.amount > 0) {
        addFloater(event.target, `-${event.amount} ♥`, 'harm');
        state.shakeSide = event.target;
        playHitSound(event.amount);
      } else {
        addFloater(event.target, 'BLOCKED', 'guard');
        playShieldSound();
      }
    } else if (event.type === 'heal' && event.amount > 0) {
      addFloater(event.target, `+${event.amount} ♥`, 'mend');
      playHealSound();
    } else if (event.type === 'shield') {
      addFloater(event.target, `🛡️ +${event.amount}`, 'guard');
      playShieldSound();
    } else if (event.type === 'burn') {
      addFloater(event.target, `🔥 Burn ${event.amount}`, 'burn');
      playBurnSound();
    } else if (event.type === 'counter') {
      addFloater(event.target, `🌿 Counter ${event.amount}`, 'guard');
    } else if (event.type === 'draw' && event.amount > 0) {
      addFloater(event.target, `🂠 +${event.amount}`, 'draw');
      playDrawSound();
    } else if (event.type === 'energy') {
      addFloater(event.target, `◆ +${event.amount}`, 'draw');
    } else if (event.type === 'resonance') {
      addFloater(event.target, `✦ RESONANCE +${event.amount}`, 'resonance');
      playResonanceSound(state.duel.chainCount);
    }
  }
  if (state.shakeSide && !shotMode) {
    const side = state.shakeSide;
    setTimeout(() => { if (state.shakeSide === side) { state.shakeSide = null; draw(); } }, 480);
  }
}

function finishIfOver() {
  const duel = state.duel;
  if (!duel || duel.phase !== 'over') return false;
  state.screen = 'over';
  state.busy = false;
  if (!state.recorded && !shotMode) {
    state.recorded = true;
    if (duel.winner === 'player') { state.wins += 1; state.streak += 1; }
    else { state.losses += 1; state.streak = 0; }
    saveRecord();
  }
  state.message = duel.winner === 'player' ? 'Victory! The court applauds.' : 'Defeat. The ember dies… this time.';
  if (!shotMode) {
    if (duel.winner === 'player') playVictoryFanfare(); else playDefeatDirge();
  }
  draw();
  return true;
}

function startDuel() {
  state.token += 1;
  state.duelCount += 1;
  state.duel = createDuel({ seed: baseSeed + state.duelCount * 7919, difficulty: state.difficulty });
  state.screen = 'duel';
  state.selected = -1;
  state.busy = false;
  state.recorded = false;
  state.floaters = [];
  state.shakeSide = null;
  state.lastPlayed = null;
  state.message = 'Your move: click a glowing card, or press 1–7 then Enter.';
  playTurnSound();
  draw();
}

function playCardAt(index) {
  const duel = state.duel;
  if (state.screen !== 'duel' || state.busy || !duel || duel.phase !== 'player') return;
  const cardId = duel.player.hand[index];
  if (!cardId) return;
  const card = cardById(cardId);
  state.selected = index;
  if (card.cost > duel.player.energy) {
    state.message = `${card.name} costs ◆${card.cost} — you hold ◆${duel.player.energy}. Chain cheaper cards or end the turn.`;
    playDeniedSound();
    draw();
    return;
  }
  const events = playCard(duel, duel.player, index);
  state.selected = -1;
  presentEvents(events, 'player');
  state.message = duel.player.energy > 0
    ? `${card.name} lands. ◆${duel.player.energy} Ember left — keep chaining or press E.`
    : `${card.name} lands. Ember spent — press E to end the turn.`;
  if (!finishIfOver()) draw();
}

function runLordTurn(token) {
  const duel = state.duel;
  if (token !== state.token || !duel) return;
  if (finishIfOver()) return;
  const index = chooseLordPlay(duel);
  if (index === -1) {
    endTurn(duel); // back to the player, next round
    state.busy = false;
    state.selected = -1;
    state.message = `Round ${duel.round}: ◆${duel.player.energy} Ember. Read the intent, then strike.`;
    playTurnSound();
    if (!finishIfOver()) draw();
    return;
  }
  const card = cardById(duel.lord.hand[index]);
  const events = playCard(duel, duel.lord, index);
  presentEvents(events, 'lord');
  state.message = `The Lord plays ${card.name}…`;
  if (!finishIfOver()) {
    draw();
    setTimeout(() => runLordTurn(token), 850);
  }
}

function endPlayerTurn() {
  const duel = state.duel;
  if (state.screen !== 'duel' || state.busy || !duel || duel.phase !== 'player') return;
  state.busy = true;
  state.selected = -1;
  state.message = 'The Ashen Lord considers the table…';
  endTurn(duel); // hands over; burn may end it before he acts
  draw();
  if (finishIfOver()) return;
  const token = state.token;
  setTimeout(() => runLordTurn(token), 650);
}

const handlers = {
  playCardAt,
  'end-turn': endPlayerTurn,
  start: startDuel,
  rematch: startDuel,
  restart() {
    if (state.screen === 'title') startDuel();
    else startDuel();
  },
  title() {
    state.token += 1;
    state.screen = 'title';
    state.busy = false;
    draw();
  },
  chooseDifficulty(value) {
    state.difficulty = value;
    playDrawSound();
    draw();
  },
  help() {
    state.helpOpen = !state.helpOpen;
    draw();
  },
  'close-help'() {
    state.helpOpen = false;
    draw();
  },
  escape() {
    if (state.helpOpen) { state.helpOpen = false; draw(); }
  },
  mute() {
    state.muted = setMuted(!isMuted());
    state.message = state.muted ? 'Sound off (M to unmute).' : 'Sound on.';
    draw();
  },
  selectCard(index) {
    if (state.screen === 'title') return;
    if (state.duel && index < state.duel.player.hand.length) {
      state.selected = index;
      const card = cardById(state.duel.player.hand[index]);
      state.message = `${card.name} selected — Enter to play (◆${card.cost}).`;
      playDrawSound();
      draw();
    }
  },
  moveSelection(delta) {
    if (!state.duel || state.screen !== 'duel') return;
    const count = state.duel.player.hand.length;
    if (!count) return;
    const next = ((state.selected + delta) % count + count) % count;
    handlers.selectCard(next);
  },
  confirmSelection() {
    if (state.helpOpen) { handlers['close-help'](); return; }
    if (state.screen === 'title' || state.screen === 'over') { startDuel(); return; }
    if (state.selected >= 0) playCardAt(state.selected);
    else if (state.duel) {
      const first = state.duel.player.hand.findIndex(
        (id) => cardById(id).cost <= state.duel.player.energy);
      if (first !== -1) playCardAt(first);
    }
  },
};

// ---- deterministic screenshot scenes (?shot=play|title|win|loss&seed=1) ----
function stageMidDuel() {
  state.duel = createDuel({ seed: baseSeed, difficulty: 'adept' });
  const duel = state.duel;
  duel.round = 4;
  duel.phase = 'player';
  duel.chainSuit = 'ember';
  duel.chainCount = 2;
  Object.assign(duel.player, {
    health: 18, shield: 4, counter: 2, burn: 0, energy: 5, maxEnergy: 6,
    hand: ['ashen-lance', 'pyre-heart', 'mist-veil', 'riptide', 'verdant-mend', 'starfall'],
    field: ['ember-jab', 'cinder-brand', 'thorn-guard'],
  });
  Object.assign(duel.lord, {
    health: 15, shield: 3, counter: 0, burn: 2, energy: 6, maxEnergy: 6,
    hand: ['briar-lash', 'nova-sigil', 'root-snare', 'tide-cut', 'eclipse-pact'],
    field: ['starfall', 'mist-veil', 'briar-lash'],
  });
  duel.player.discard = duel.player.deck.slice(0, 8);
  duel.player.deck = duel.player.deck.slice(8, 26);
  duel.lord.discard = duel.lord.deck.slice(0, 9);
  duel.lord.deck = duel.lord.deck.slice(9, 26);
  duel.log = [];
  logLine(duel, 'You play Tide Cut.', 'player');
  logLine(duel, 'The Lord plays Mist Veil.', 'lord');
  logLine(duel, 'You play Ember Jab.', 'player');
  logLine(duel, 'Round 4 — your move.', 'system');
  logLine(duel, 'The Lord plays Briar Lash.', 'lord');
  logLine(duel, 'You play Cinder Brand (Resonance ×2).', 'player');
  logLine(duel, '🔥 Burn sears the lord for 2.', 'burn');
  logLine(duel, 'You play Thorn Guard.', 'player');
  duel.stats = { played: 9, damageDealt: 17, bestChain: 3, turnsTaken: 3 };
  state.screen = 'duel';
  state.selected = -1;
  state.lastPlayed = { side: 'player', cardId: 'thorn-guard' };
  state.message = 'Resonance lit: Ashen Lance will strike for 8. Press 1, then Enter!';
  state.wins = 2; state.losses = 1; state.streak = 2;
  addFloater('lord', '-4 ♥', 'harm');
  addFloater('player', '✦ RESONANCE +2', 'resonance');
}

function stageShot() {
  if (shotMode === 'title') {
    state.screen = 'title';
    state.wins = 2; state.losses = 1; state.streak = 2;
  } else if (shotMode === 'play') {
    stageMidDuel();
  } else if (shotMode === 'win' || shotMode === 'loss') {
    stageMidDuel();
    const duel = state.duel;
    duel.round = 7;
    duel.stats.played = 16;
    duel.phase = 'over';
    duel.floaters = [];
    state.floaters = [];
    if (shotMode === 'win') {
      duel.winner = 'player';
      duel.lord.health = 0;
      duel.player.health = 11;
      duel.stats.damageDealt = 24;
      state.wins = 3; state.streak = 3;
    } else {
      duel.winner = 'lord';
      duel.player.health = 0;
      duel.lord.health = 7;
      state.losses = 2; state.streak = 0;
    }
    state.screen = 'over';
    state.recorded = true;
  }
}

loadRecord();
bindInput(root, handlers);
if (shotMode) {
  document.body.classList.add('shot'); // freeze floaters mid-flight for the camera
  stageShot();
}
draw();

// Exposed for local smoke tests; harmless in the browser.
window.__emberhand = { state, handlers, startDuel };
