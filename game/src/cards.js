// Emberhand card catalogue: four suits, twenty original cards, and the deck recipe.
// A card is pure data. duel.js interprets `effects`; render.js paints the face.
// Effect kinds: damage, shield, burn, heal, draw, counter, energy, drain.

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', epithet: 'the Burning Court', glyph: '◆', hue: '#ff5a3c', deep: '#7a1d12' },
  tide:  { id: 'tide',  name: 'Tide',  epithet: 'the Drowned Court', glyph: '💧', hue: '#38b6ff', deep: '#0d3d63' },
  thorn: { id: 'thorn', name: 'Thorn', epithet: 'the Verdant Court', glyph: '❦', hue: '#52d273', deep: '#14532d' },
  star:  { id: 'star',  name: 'Star',  epithet: 'the Celestial Court', glyph: '✦', hue: '#ffc94d', deep: '#6b4a08' },
};

export const RARITIES = {
  common: { name: 'Common', frame: '#9aa7b8' },
  rare:   { name: 'Rare',   frame: '#4dc3ff' },
  epic:   { name: 'Epic',   frame: '#c792ff' },
};

// `art` picks the inline-SVG emblem render.js draws in the card window.
// `flavour` is the one-line court whisper printed under the rules text.
export const CARD_POOL = [
  // ---- Ember: direct harm and lingering burn -------------------------------
  { id: 'ember-jab',    suit: 'ember', name: 'Ember Jab',    cost: 1, rarity: 'common', art: 'flame',
    effects: [{ kind: 'damage', amount: 3 }], flavour: 'A handshake, Ashen style.' },
  { id: 'cinder-brand', suit: 'ember', name: 'Cinder Brand', cost: 2, rarity: 'common', art: 'brand',
    effects: [{ kind: 'damage', amount: 2 }, { kind: 'burn', amount: 3 }], flavour: 'It keeps signing your name.' },
  { id: 'ashen-lance',  suit: 'ember', name: 'Ashen Lance',  cost: 3, rarity: 'rare',   art: 'lance',
    effects: [{ kind: 'damage', amount: 6 }], flavour: 'Forged from a fallen banner.' },
  { id: 'pyre-heart',   suit: 'ember', name: 'Pyre Heart',   cost: 4, rarity: 'epic',   art: 'heart',
    effects: [{ kind: 'damage', amount: 7 }, { kind: 'burn', amount: 2 }], flavour: 'The court applauds. Then coughs.' },
  { id: 'smoulder',     suit: 'ember', name: 'Smoulder',     cost: 0, rarity: 'common', art: 'coal',
    effects: [{ kind: 'burn', amount: 2 }], flavour: 'Patience, weaponised.' },

  // ---- Tide: card flow and veils -------------------------------------------
  { id: 'tide-cut',     suit: 'tide', name: 'Tide Cut',      cost: 1, rarity: 'common', art: 'wave',
    effects: [{ kind: 'damage', amount: 2 }, { kind: 'draw', amount: 1 }], flavour: 'The sea edits. You bleed footnotes.' },
  { id: 'mist-veil',    suit: 'tide', name: 'Mist Veil',     cost: 1, rarity: 'common', art: 'mist',
    effects: [{ kind: 'shield', amount: 5 }], flavour: 'Hard to duel what you cannot find.' },
  { id: 'riptide',      suit: 'tide', name: 'Riptide',       cost: 2, rarity: 'rare',   art: 'spiral',
    effects: [{ kind: 'damage', amount: 4 }, { kind: 'draw', amount: 1 }], flavour: 'It returns everything. Eventually.' },
  { id: 'deep-current', suit: 'tide', name: 'Deep Current',  cost: 2, rarity: 'rare',   art: 'current',
    effects: [{ kind: 'draw', amount: 2 }, { kind: 'energy', amount: 1 }], flavour: 'Borrow from tomorrow\'s tide.' },
  { id: 'drown-the-bell', suit: 'tide', name: 'Drown the Bell', cost: 4, rarity: 'epic', art: 'bell',
    effects: [{ kind: 'damage', amount: 5 }, { kind: 'shield', amount: 4 }], flavour: 'No toll. No warning. Just water.' },

  // ---- Thorn: guard, mend and answer back ----------------------------------
  { id: 'thorn-guard',  suit: 'thorn', name: 'Thorn Guard',  cost: 1, rarity: 'common', art: 'shieldleaf',
    effects: [{ kind: 'shield', amount: 4 }, { kind: 'counter', amount: 2 }], flavour: 'Every fence here bites.' },
  { id: 'briar-lash',   suit: 'thorn', name: 'Briar Lash',   cost: 2, rarity: 'common', art: 'lash',
    effects: [{ kind: 'damage', amount: 4 }], flavour: 'The garden objects to you.' },
  { id: 'verdant-mend', suit: 'thorn', name: 'Verdant Mend', cost: 2, rarity: 'rare',   art: 'bloom',
    effects: [{ kind: 'heal', amount: 5 }], flavour: 'Roots remember how you were.' },
  { id: 'root-snare',   suit: 'thorn', name: 'Root Snare',   cost: 3, rarity: 'rare',   art: 'roots',
    effects: [{ kind: 'shield', amount: 6 }, { kind: 'draw', amount: 1 }], flavour: 'Stand still. Grow. Win.' },
  { id: 'wild-bloom',   suit: 'thorn', name: 'Wild Bloom',   cost: 4, rarity: 'epic',   art: 'flower',
    effects: [{ kind: 'heal', amount: 4 }, { kind: 'shield', amount: 5 }, { kind: 'counter', amount: 2 }],
    flavour: 'Spring, with opinions.' },

  // ---- Star: heavy light and second chances --------------------------------
  { id: 'starfall',     suit: 'star', name: 'Starfall',      cost: 2, rarity: 'common', art: 'meteor',
    effects: [{ kind: 'damage', amount: 4 }], flavour: 'Wish quickly. Duck faster.' },
  { id: 'nova-sigil',   suit: 'star', name: 'Nova Sigil',    cost: 3, rarity: 'rare',   art: 'sigil',
    effects: [{ kind: 'damage', amount: 3 }, { kind: 'draw', amount: 1 }, { kind: 'energy', amount: 1 }],
    flavour: 'A signature written in light.' },
  { id: 'celestial-grace', suit: 'star', name: 'Celestial Grace', cost: 3, rarity: 'rare', art: 'halo',
    effects: [{ kind: 'heal', amount: 3 }, { kind: 'draw', amount: 2 }], flavour: 'Mercy, itemised.' },
  { id: 'comet-duel',   suit: 'star', name: 'Comet Duel',    cost: 4, rarity: 'epic',   art: 'comet',
    effects: [{ kind: 'damage', amount: 8 }], flavour: 'It only visits to settle scores.' },
  { id: 'eclipse-pact', suit: 'star', name: 'Eclipse Pact',  cost: 3, rarity: 'epic',   art: 'eclipse',
    effects: [{ kind: 'drain', amount: 4 }], flavour: 'Sign in shadow. Collect in blood.' },
];

const BY_ID = new Map(CARD_POOL.map((card) => [card.id, card]));

export function cardById(id) {
  const card = BY_ID.get(id);
  if (!card) throw new Error(`unknown card id: ${id}`);
  return card;
}

// Copies per card in a 35-card court deck: commons are the bread, epics the spice.
const COPIES = { common: 2, rare: 2, epic: 1 };

export function buildDeckRecipe() {
  const recipe = [];
  for (const card of CARD_POOL) {
    for (let i = 0; i < COPIES[card.rarity]; i++) recipe.push(card.id);
  }
  return recipe; // 20 cards -> 8 common x2 + 7 rare x2 + 5 epic x1 = 35 ids
}

export function describeEffect(effect) {
  switch (effect.kind) {
    case 'damage':  return `Deal ${effect.amount}`;
    case 'shield':  return `Shield ${effect.amount}`;
    case 'burn':    return `Burn ${effect.amount}`;
    case 'heal':    return `Heal ${effect.amount}`;
    case 'draw':    return `Draw ${effect.amount}`;
    case 'counter': return `Counter ${effect.amount}`;
    case 'energy':  return `+${effect.amount} Ember`;
    case 'drain':   return `Drain ${effect.amount}`;
    default:        return effect.kind;
  }
}

export function rulesText(card) {
  return card.effects.map(describeEffect).join(' · ');
}

// The headline number printed big on the card face: harm first, then guard, then mend.
export function headlineStat(card) {
  const find = (kind) => card.effects.find((e) => e.kind === kind);
  if (find('damage')) return { label: 'ATK', value: find('damage').amount };
  if (find('drain')) return { label: 'DRN', value: find('drain').amount };
  if (find('shield')) return { label: 'DEF', value: find('shield').amount };
  if (find('heal')) return { label: 'MND', value: find('heal').amount };
  if (find('burn')) return { label: 'BRN', value: find('burn').amount };
  return { label: '✦', value: card.cost };
}
