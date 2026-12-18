# Emberhand — Duels of the Ashen Court

An original duelling card game in plain HTML/CSS/JavaScript — no libraries, no
network, no build step. You face **the Ashen Lord** across a candle-lit table:
both duelists hold 24 health, a 35-card court deck, and a hand of burning,
drowning, thorned and starlit cards. Bring him to zero before he does the same
to you.

![The duel table](screenshots/1-play.jpg)

## How to play

- **Ember ◆** is your energy. It refills every round and grows from 3 to 8, so
  early rounds are skirmishes and late rounds are avalanches. Play as many
  cards as you can afford, then **End Turn**.
- **Four suits, four tempers.** Ember ◆ burns (direct harm + lingering Burn),
  Tide 💧 flows (draw and veils), Thorn ❦ endures (shield, healing, Counter
  thorns), Star ✦ blazes (heavy hits, Drain, second chances). Twenty original
  cards, each with cost, rarity frame, painted emblem and a court whisper.
- **Resonance.** Chain cards of one suit in a single turn and each further
  same-suit card gains **+2** on its main effect. Sequencing is the game:
  a 1-cost Ember Jab before Pyre Heart turns a bonfire into an execution.
- **Read the intent.** The Lord telegraphs his plan every round — ASSAULT,
  FORTIFY, MEND, IGNITE, GATHER, or EXECUTION when he holds lethal. Shield
  soaks harm but not Burn; Counter reflects harm back at attackers; Drain
  heals for the harm dealt.
- **The Lord thinks.** His AI hunts lethal, presses wounded foes, mends real
  wounds instead of wasting healing, lights Burn early, keeps Resonance
  chains singing, and holds weak cards for better rounds. Three difficulties
  (Novice 20♥ / Adept 24♥ / Ashen Lord 28♥ and +1 harm), a persistent
  win/loss record and streak, a duel chronicle, floating damage numbers,
  card-slam and shake animations, and fully synthesised WebAudio sound.

### Controls

| Input | Action |
|---|---|
| Click a glowing card | Play it |
| `1`–`7` then `Enter` | Select, then play |
| `←` / `→` | Move selection |
| `E` | End turn |
| `H` | Help overlay |
| `R` | Restart / rematch |
| `M` | Mute |

## Run it

```sh
node serve.ts            # then open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser — everything is
static and offline. Deterministic scenes for screenshots:
`?shot=title|play|win|loss&seed=1`.

## Layout

```
main.ts                  hand-in: copies game/ + screenshots/, writes dossier.json
serve.ts                 tiny local static server for game/
vendor/makefun-game.ts   vendored make.fun dossier library (unmodified)
shots.json               screenshot scenes (name + query)
screenshots/             1-play.jpg (cover), 2-title.jpg, 3-win.jpg, 4-loss.jpg
game/
  index.html             page shell
  src/
    cards.js             the 20-card catalogue: suits, rarities, deck recipe
    duel.js              duel state machine: turns, Ember, Resonance, win/loss
    opponent.js          the Ashen Lord's AI and telegraphed intent
    render.js            card faces, SVG emblems, table and screens
    audio.js             WebAudio-synthesised sound effects (no audio files)
    input.js             mouse delegation + full keyboard map
    main.js              app state, Lord-turn animation, screenshot staging
    style.css            ash-plum table, card frames, animations
```

MIT licensed — see `LICENSE`.

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/meteorkmj/best-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/meteorkmj/best-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
