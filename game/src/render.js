// Emberhand rendering: card faces with painted SVG emblems, the duel table,
// title / victory / defeat / help screens. Pure string templates — input.js
// wires events by delegation on data-action attributes, main.js owns state.

import { RARITIES, SUITS, cardById, headlineStat, rulesText } from './cards.js';
import { healthFraction, resonanceBonus } from './duel.js';
import { lordIntent, lordTaunt } from './opponent.js';

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

// One emblem per card, drawn as inline SVG strokes in the suit colour.
const EMBLEMS = {
  flame: '<path d="M50 8 C62 28 78 38 78 60 a28 28 0 1 1 -56 0 C22 42 34 34 40 20 C44 30 50 34 54 36 C50 26 48 16 50 8Z"/>',
  brand: '<circle cx="50" cy="50" r="30"/><path d="M50 28 v44 M32 50 h36 M38 34 l24 32 M62 34 L38 66"/>',
  lance: '<path d="M50 6 L62 44 L50 58 L38 44Z"/><path d="M50 58 v34 M34 78 h32"/>',
  heart: '<path d="M50 88 C18 62 14 38 30 26 C42 17 50 28 50 36 C50 28 58 17 70 26 C86 38 82 62 50 88Z"/>',
  coal: '<path d="M26 68 L40 34 L64 26 L80 52 L68 78 L36 80Z"/><path d="M40 34 L52 58 L68 78 M52 58 L80 52"/>',
  wave: '<path d="M8 38 C24 22 36 54 52 38 C68 22 80 54 94 38"/><path d="M8 62 C24 46 36 78 52 62 C68 46 80 78 94 62"/>',
  mist: '<path d="M16 34 h58 M26 52 h58 M14 70 h48"/><circle cx="76" cy="70" r="9"/>',
  spiral: '<path d="M50 50 m-6 0 a6 6 0 1 1 6 6 a14 14 0 1 1 -14 -14 a24 24 0 1 1 24 24 a36 36 0 1 1 -36 -36"/>',
  current: '<path d="M14 30 C36 14 62 44 86 26"/><path d="M14 56 C36 40 62 70 86 52"/><path d="M74 44 l12 8 -14 4"/>',
  bell: '<path d="M50 14 a30 30 0 0 1 30 30 c0 18 6 24 10 28 H10 c4 -4 10 -10 10 -28 a30 30 0 0 1 30 -30Z"/><circle cx="50" cy="84" r="7"/>',
  shieldleaf: '<path d="M50 8 L82 20 V48 C82 72 68 86 50 94 C32 86 18 72 18 48 V20Z"/><path d="M50 76 C50 52 58 38 72 30 C72 52 64 68 50 76Z"/>',
  lash: '<path d="M18 84 C44 70 30 44 56 36 C78 29 82 14 78 8"/><path d="M56 36 l14 -4 M48 48 l14 2 M38 62 l12 6"/>',
  bloom: '<circle cx="50" cy="50" r="10"/><path d="M50 14 C60 28 60 38 50 44 C40 38 40 28 50 14Z"/><path d="M86 50 C72 60 62 60 56 50 C62 40 72 40 86 50Z"/><path d="M50 86 C40 72 40 62 50 56 C60 62 60 72 50 86Z"/><path d="M14 50 C28 40 38 40 44 50 C38 60 28 60 14 50Z"/>',
  roots: '<path d="M50 10 v26"/><path d="M50 36 C38 48 28 52 16 54 M50 36 C62 48 72 52 84 54 M50 36 v30 M50 66 C42 76 34 82 24 86 M50 66 C58 76 66 82 76 86"/>',
  flower: '<circle cx="50" cy="34" r="14"/><path d="M50 48 v42 M50 66 C36 66 28 58 26 46 C40 48 48 54 50 66Z M50 76 C64 76 72 68 74 56 C60 58 52 64 50 76Z"/>',
  meteor: '<circle cx="66" cy="66" r="18"/><path d="M54 54 L16 16 M64 48 L34 14 M48 64 L14 34"/>',
  sigil: '<path d="M50 8 L60 40 L92 50 L60 60 L50 92 L40 60 L8 50 L40 40Z"/><circle cx="50" cy="50" r="9"/>',
  halo: '<ellipse cx="50" cy="34" rx="34" ry="12"/><path d="M28 58 C38 78 62 78 72 58 M50 52 v22"/>',
  comet: '<circle cx="34" cy="66" r="17"/><path d="M46 54 L88 12 M52 64 L92 34 M40 50 L70 8"/>',
  eclipse: '<circle cx="50" cy="50" r="26"/><path d="M50 6 v14 M50 80 v14 M6 50 h14 M80 50 h14 M19 19 l10 10 M71 71 l10 10 M81 19 L71 29 M29 71 L19 81"/>',
};

export function emblemSvg(card) {
  const suit = SUITS[card.suit];
  const paths = EMBLEMS[card.art] ?? EMBLEMS.sigil;
  return `<svg class="emblem" viewBox="0 0 100 100" style="color:${suit.hue}" aria-hidden="true">`
    + `<g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${paths}</g></svg>`;
}

export function suitGlyph(suitId) {
  const suit = SUITS[suitId];
  if (suitId === 'tide') return '<span class="glyph drop" aria-hidden="true"></span>';
  if (suitId === 'thorn') return '<span class="glyph leaf" aria-hidden="true"></span>';
  return `<span class="glyph" aria-hidden="true">${suit.glyph}</span>`;
}

// A full card face. opts: {index, playable, selected, mini, bonus, keyHint}
export function cardFaceHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const rarity = RARITIES[card.rarity];
  const stat = headlineStat(card);
  const classes = ['card', `suit-${card.suit}`, `rarity-${card.rarity}`];
  if (opts.mini) classes.push('mini');
  if (opts.playable) classes.push('playable');
  if (opts.selected) classes.push('selected');
  if (opts.justPlayed) classes.push('just-played');
  if (opts.dim) classes.push('dim');
  const interactive = opts.index !== undefined;
  const tag = interactive ? 'button' : 'div';
  const attrs = interactive
    ? ` type="button" data-action="card" data-index="${opts.index}" aria-label="Play ${escapeHtml(card.name)}, cost ${card.cost}, ${escapeHtml(rulesText(card))}"`
    : '';
  const bonus = opts.bonus ? `<span class="resonance-tag">Resonance +${opts.bonus}</span>` : '';
  const keyHint = opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : '';
  return `<${tag} class="${classes.join(' ')}" style="--suit:${suit.hue};--deep:${suit.deep};--frame:${rarity.frame}"${attrs}>`
    + `<span class="card-top"><span class="cost-gem" title="Ember cost"><i>${card.cost}</i></span>`
    + `<span class="card-name">${escapeHtml(card.name)}</span>${suitGlyph(card.suit)}</span>`
    + `<span class="card-window">${emblemSvg(card)}<span class="window-sheen"></span></span>`
    + `<span class="card-suitline">${suit.name} · ${rarity.name}</span>`
    + `<span class="card-rules">${escapeHtml(rulesText(card))}</span>`
    + (opts.mini ? '' : `<span class="card-flavour">“${escapeHtml(card.flavour)}”</span>`)
    + `<span class="card-stat"><b>${stat.value}</b><small>${stat.label}</small></span>`
    + bonus + keyHint
    + `</${tag}>`;
}

export function cardBackHtml(extraClass = '') {
  return `<div class="card-back ${extraClass}" aria-hidden="true"><span class="back-sigil">✦</span><span class="back-ring"></span></div>`;
}

function statusPips(who) {
  const pips = [];
  if (who.shield > 0) pips.push(`<span class="pip shield-pip" title="Shield absorbs harm">🛡️ ${who.shield}</span>`);
  if (who.burn > 0) pips.push(`<span class="pip burn-pip" title="Burn ticks each round">🔥 ${who.burn}</span>`);
  if (who.counter > 0) pips.push(`<span class="pip counter-pip" title="Counter reflects harm">🌿 ${who.counter}</span>`);
  return pips.length ? `<span class="pips">${pips.join('')}</span>` : '<span class="pips empty">—</span>';
}

export function duelistPanelHtml(duel, side, state) {
  const who = side === 'player' ? duel.player : duel.lord;
  const pct = Math.round(healthFraction(who) * 100);
  const low = who.health <= 6 ? ' low' : '';
  const shake = state.shakeSide === side ? ' shake' : '';
  const portrait = side === 'player' ? '🂡' : '👑';
  const energy = side === 'player'
    ? `<span class="energy" title="Ember energy">${'◆'.repeat(who.energy)}<span class="spent">${'◇'.repeat(Math.max(0, who.maxEnergy - who.energy))}</span> <b>${who.energy}/${who.maxEnergy}</b></span>`
    : `<span class="energy lord-energy" title="The Lord's Ember">◆ <b>${who.energy}/${who.maxEnergy}</b></span>`;
  return `<section class="duelist ${side}${shake}" aria-label="${escapeHtml(who.name)}">`
    + `<div class="portrait ${side}">${portrait}</div>`
    + `<div class="duelist-main"><div class="duelist-name">${escapeHtml(who.name)} ${statusPips(who)}</div>`
    + `<div class="healthbar${low}"><span class="health-fill" style="width:${pct}%"></span>`
    + `<span class="health-text">♥ ${Math.max(0, who.health)} / ${who.maxHealth}</span></div></div>`
    + `<div class="duelist-side">${energy}`
    + `<span class="pile-counts" title="Deck / discard">🂠 ${who.deck.length} · ♻ ${who.discard.length}</span></div>`
    + `</section>`;
}

function fieldRowHtml(duel, side, state) {
  const who = side === 'player' ? duel.player : duel.lord;
  const cards = who.field.map((id, i) => cardFaceHtml(cardById(id), {
    mini: true,
    justPlayed: state.lastPlayed && state.lastPlayed.side === side && i === who.field.length - 1,
  })).join('');
  const label = side === 'player' ? 'Your played cards' : "The Lord's played cards";
  const tag = side === 'player' ? 'YOUR FIELD' : "LORD'S FIELD";
  return `<div class="field-row ${side}" data-label="${tag}" aria-label="${label}">${cards || '<span class="field-empty">— the table waits —</span>'}</div>`;
}

function lordHandHtml(duel) {
  const backs = duel.lord.hand.map((_, i) =>
    `<span class="back-wrap" style="--tilt:${(i - (duel.lord.hand.length - 1) / 2) * 4}deg">${cardBackHtml()}</span>`).join('');
  return `<div class="lord-hand" aria-label="The Lord holds ${duel.lord.hand.length} cards">${backs}`
    + `<span class="hand-count">${duel.lord.hand.length} in hand</span></div>`;
}

function playerHandHtml(duel, state) {
  const yourTurn = duel.phase === 'player' && !state.busy;
  const cards = duel.player.hand.map((id, index) => {
    const card = cardById(id);
    return cardFaceHtml(card, {
      index,
      playable: yourTurn && card.cost <= duel.player.energy,
      dim: yourTurn && card.cost > duel.player.energy,
      selected: state.selected === index,
      bonus: yourTurn ? resonanceBonus(duel, card) : 0,
      keyHint: index < 7 ? String(index + 1) : '',
    });
  }).join('');
  return `<div class="player-hand" role="group" aria-label="Your hand">${cards || '<span class="field-empty">No cards — end the turn to draw.</span>'}</div>`;
}

function logHtml(duel) {
  const lines = duel.log.slice(-9).map((entry) =>
    `<li class="log-${entry.tone}">${escapeHtml(entry.text)}</li>`).join('');
  return `<aside class="chronicle" aria-label="Duel chronicle"><h2>📜 Chronicle</h2><ul>${lines}</ul>`
    + `<div class="chronicle-tip">✦ <b>Resonance:</b> chain one suit — every further same-suit card gains +2. `
    + `🛡️ soaks harm, 🔥 Burn ignores it, 🌿 Counter bites back.</div></aside>`;
}

function intentHtml(duel) {
  if (duel.phase === 'over') return '';
  const intent = lordIntent(duel);
  return `<div class="intent" role="note"><span class="intent-icon">${intent.icon}</span>`
    + `<span><b>${escapeHtml(intent.label)}</b><small>${escapeHtml(intent.detail)}</small></span>`
    + `<span class="taunt">${escapeHtml(lordTaunt(duel))}</span></div>`;
}

function chainHtml(duel) {
  if (duel.chainCount < 2 || !duel.chainSuit) {
    return '<div class="chain idle">Chain one suit to ignite <b>Resonance +2</b></div>';
  }
  const suit = SUITS[duel.chainSuit];
  return `<div class="chain lit" style="--suit:${suit.hue}">🔥 Resonance ×${duel.chainCount} — next ${suit.name} card +2</div>`;
}

export function boardHtml(state) {
  const duel = state.duel;
  const yourTurn = duel.phase === 'player' && !state.busy;
  const turnLabel = duel.phase === 'over' ? 'Duel decided'
    : duel.phase === 'player' ? (state.busy ? 'Resolving…' : 'Your turn — play cards, then End Turn (E)')
    : 'The Ashen Lord is playing…';
  const floaters = state.floaters.map((f) =>
    `<span class="floater ${f.kind} at-${f.side}" style="--drift:${f.drift}px">${escapeHtml(f.text)}</span>`).join('');
  return `<main class="table">`
    + `<div class="table-main">`
    + `<header class="topbar"><span class="brand">✦ EMBERHAND</span>`
    + `<span class="round-badge">Round ${duel.round}</span>`
    + `<span class="turn-label">${turnLabel}</span>`
    + `<span class="top-actions">`
    + `<button type="button" data-action="mute" title="Sound (M)">${state.muted ? '🔇' : '🔊'}</button>`
    + `<button type="button" data-action="help" title="How to play (H)">? Help</button>`
    + `<button type="button" data-action="restart" title="Restart duel (R)">↻ Restart</button></span></header>`
    + duelistPanelHtml(duel, 'lord', state)
    + `<div class="lord-zone">${lordHandHtml(duel)}${intentHtml(duel)}</div>`
    + fieldRowHtml(duel, 'lord', state)
    + `<div class="centre-line"><span class="vs">⚔</span>${chainHtml(duel)}`
    + `<span class="streak">Streak ${state.streak} · Wins ${state.wins}–${state.losses}</span></div>`
    + fieldRowHtml(duel, 'player', state)
    + duelistPanelHtml(duel, 'player', state)
    + `<div class="hand-zone">${playerHandHtml(duel, state)}`
    + `<div class="hand-actions"><p class="hint">${escapeHtml(state.message)}</p>`
    + `<button type="button" class="end-turn" data-action="end-turn" ${yourTurn ? '' : 'disabled'}>End Turn ⏎<small>key E</small></button>`
    + `</div></div>`
    + `</div>`
    + logHtml(duel)
    + floaters
    + `</main>`;
}

export function titleHtml(state) {
  const showcase = ['pyre-heart', 'drown-the-bell', 'wild-bloom', 'comet-duel']
    .map((id, i) => `<span class="showcase-card" style="--tilt:${(i - 1.5) * 7}deg">${cardFaceHtml(cardById(id))}</span>`).join('');
  const difficulties = ['novice', 'adept', 'lord'].map((id) => {
    const labels = { novice: '🌱 Novice · 20♥', adept: '⚔️ Adept · 24♥', lord: '👑 Ashen Lord · 28♥' };
    return `<button type="button" class="difficulty${state.difficulty === id ? ' chosen' : ''}" data-action="difficulty" data-value="${id}">${labels[id]}</button>`;
  }).join('');
  return `<main class="title-screen">`
    + `<div class="title-copy"><p class="kicker">✦ A DUEL OF THE ASHEN COURT ✦</p>`
    + `<h1>EMBER<span>HAND</span></h1>`
    + `<p class="subtitle">Outplay the Ashen Lord in a duel of burning, drowning, thorned and starlit cards. `
    + `Spend Ember, chain one suit for <b>Resonance +2</b>, read his telegraphed intent — and bring 24 health to zero.</p>`
    + `<div class="suit-legend">${Object.values(SUITS).map((s) =>
      `<span style="--suit:${s.hue}">${suitGlyph(s.id)} ${s.name}<small>${s.epithet}</small></span>`).join('')}</div>`
    + `<div class="difficulty-row" role="group" aria-label="Difficulty">${difficulties}</div>`
    + `<button type="button" class="start-duel" data-action="start">⚔ Begin the Duel</button>`
    + `<p class="title-keys">Keys <b>1–7</b> select · <b>Enter</b> play · <b>E</b> end turn · <b>H</b> help · <b>R</b> restart · <b>M</b> mute`
    + (state.wins + state.losses > 0 ? ` &nbsp;·&nbsp; Record ${state.wins}–${state.losses}, streak ${state.streak}` : '')
    + `</p></div>`
    + `<div class="showcase">${showcase}</div>`
    + `</main>`;
}

export function endOverlayHtml(state) {
  const duel = state.duel;
  const won = duel.winner === 'player';
  const stats = duel.stats;
  const rows = [
    ['Rounds fought', duel.round],
    ['Cards you played', stats.played],
    ['Harm you dealt', stats.damageDealt],
    ['Best Resonance chain', `×${Math.max(1, stats.bestChain)}`],
    ['Health remaining', `${Math.max(0, duel.player.health)} ♥`],
  ].map(([label, value]) => `<div class="stat-row"><span>${label}</span><b>${value}</b></div>`).join('');
  return `<div class="end-overlay ${won ? 'victory' : 'defeat'}" role="dialog" aria-label="${won ? 'Victory' : 'Defeat'}">`
    + `<div class="end-card"><p class="kicker">${won ? '👑 THE COURT IS YOURS' : '🕯️ THE EMBER DIES'}</p>`
    + `<h2>${won ? 'VICTORY' : 'DEFEAT'}</h2>`
    + `<p class="end-taunt">${escapeHtml(lordTaunt(duel))}</p>`
    + `<div class="end-stats">${rows}</div>`
    + `<p class="end-record">Record ${state.wins}–${state.losses} · streak ${state.streak}</p>`
    + `<div class="end-actions"><button type="button" class="start-duel" data-action="rematch">↻ Rematch (R)</button>`
    + `<button type="button" class="ghost-button" data-action="title">Title screen</button></div>`
    + `</div></div>`;
}

export function helpOverlayHtml() {
  return `<div class="help-overlay" role="dialog" aria-label="How to play"><div class="help-card">`
    + `<h2>How to duel</h2>`
    + `<ul>`
    + `<li><b>Goal:</b> reduce the Ashen Lord to 0 ♥ before he does the same to you.</li>`
    + `<li><b>Ember ◆</b> is your energy: it refills each round and grows 3 → 8. Play as many cards as you can afford, then <b>End Turn</b>.</li>`
    + `<li><b>Resonance:</b> play two cards of one suit in a turn and the next same-suit card gains <b>+2</b>. Chains are power.</li>`
    + `<li><b>🛡️ Shield</b> soaks harm (but not 🔥 Burn, which ticks every round). <b>🌿 Counter</b> reflects harm at attackers. <b>Drain</b> heals for the harm dealt.</li>`
    + `<li><b>Intent:</b> the Lord telegraphs his plan each round — EXECUTION means shield or heal <i>now</i>.</li>`
    + `<li><b>Keys:</b> 1–7 select a card, Enter plays it, E ends the turn, H help, R restart, M mute. Clicking a glowing card plays it too.</li>`
    + `</ul>`
    + `<button type="button" class="start-duel" data-action="close-help">Back to the duel</button>`
    + `</div></div>`;
}

export function renderApp(root, state) {
  let html;
  if (state.screen === 'title') html = titleHtml(state);
  else {
    html = boardHtml(state);
    if (state.screen === 'over') html += endOverlayHtml(state);
  }
  if (state.helpOpen) html += helpOverlayHtml();
  root.innerHTML = html;
  const status = document.getElementById('status');
  if (status && state.duel) {
    status.textContent = `Round ${state.duel.round}. You ${state.duel.player.health} health, `
      + `Lord ${state.duel.lord.health} health. ${state.message}`;
  }
}
