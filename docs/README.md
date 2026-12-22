# kiripad.dev: how the page is built

One page to find your way. The code is native ES modules under `src/`. Visitors get them packed
into one file, `dist/app.js` (`npm run stamp` makes it, and it is committed); open the page with `?src` to run `src/` itself while you work. `?legacy` still loads the old `scripts/legacy.js` (about to be deleted; ignore it).

| doc | for |
|---|---|
| [recipes.md](recipes.md) | step-by-step changes: lines, numbers, behaviours, reactions, events, speakers, scenes, actors, tests |
| [events.md](events.md) | every bus event: payload, who emits it and exactly when, who listens |
| [pitfalls.md](pitfalls.md) | what bites: random draws, two clocks, the lint, claims, speech gates, modes, the cache, legacy bugs kept |
| `src/README.md` | the full core contract and where each legacy function went (reference) |
| `REFACTOR-NOTES.md` | how the old code and the test harness behave (reference) |

## Layers: who may import whom

A file imports only from a layer with a lower number, or from its own package. `node scripts/lint-layers.mjs` enforces it.

| layer | folder | package | may import |
|---|---|---|---|
| 1 | `src/core/` | core: `clock view bus events lines speech machine claims tune debug commands` | core only |
| 2 | `src/world/` | world: `world loop drag shatter cut fx stretch bite math` | core |
| 3 | `src/actors/` | one package per actor: `cards.js`, `katana.js`, `hand/`, `severed/`, `shelf.js` | core, world. **Never another actor** |
| 4 | `src/page/`, `src/lines/` | two packages (not each other) | core, world, actors |
| 4.5 | `src/scenes/`, `src/phrasebook/` | two packages (not each other) | the above, and `page/` |
| 5 | `src/reactions.js`, `src/main.js` | the glue | everything |

Actors talk only through the bus (`core/events.js`): an actor emits, `src/reactions.js` answers by calling another feature's
public API. Every module exports `install(app)`; `app` holds every module by its name in `ORDER` plus `app.reduced` and `app.root`.

## Where each feature lives

| feature | code | its lines | styles |
|---|---|---|---|
| project grid, post reader, search, card tilt | `src/page/directory.js`, `reader.js`, `search.js`, `tilt.js` | | `styles/cards.css` |
| physics world, pointer drag, throw, autoscroll | `src/world/world.js`, `loop.js`, `drag.js` | | `styles/physics.css` |
| smash (impacts), particles, screen shake | `src/world/shatter.js`, `fx.js` | | `styles/physics.css` |
| the blade's cut, stab, wounds | `src/world/cut.js` (reads `world.blade`) | `card.cutting/stab/slice`, `katana.cut/brag` | |
| cards: pull, tear, agony, panic, regrow | `src/actors/cards.js` | `src/lines/cards.js` | |
| katana: reveal, draw, equip, sheathe | `src/actors/katana.js` | `src/lines/katana.js` | `styles/physics.css` |
| the arm's hand (one file per state) | `src/actors/hand/index.js` (tick, speech, sever), `behaviours/<state>.js`, `tug.js` (tug, slip, rip, crush helpers), `draw.js`, `poses.js`, `zones.js` | `src/lines/hand.js` | `styles/hand.css` |
| cut-off hands (one file per state) | `src/actors/severed/index.js`, `behaviours/<state>.js`, `gait.js` (legs, walking forces) | `src/lines/severed.js` | `styles/hand.css` |
| the old hand pokes your still cursor first, then turns with the arm (idle-old) | `src/actors/severed/pester.js` (who, the pace), `severed/behaviours/pester.js`, `hand/behaviours/mine.js` ("that's MY job") | `sev.pester*`, `hand.pester*` | |
| old hands dance in crazy mode, the arm bobs along | `src/actors/severed/dance.js` (groove, the inline overrides of crazy mode's hiding), `behaviours/dance.js`, `jive.js`, `freeze.js`; `src/actors/hand/bob.js` | `sev.dance/jive/freeze/pretend`, `hand.bob/danced` | inline styles only |
| the secret shelf (棚 tana) | `src/actors/shelf.js`; opened by `src/page/kiri.js` (typed), `src/page/search.js` (Enter), `src/page/slash.js` (katana across 棚) | `src/lines/shelf.js` (toasts) | `styles/physics.css` |
| who reacts to whom | `src/reactions.js` (`RULES`, plus `hand.senses(...)` for the shelf) | | |
| speech bubbles (every one) | `src/core/speech.js`; each actor calls `defineSpeaker` in its `install` | | `styles/physics.css`, `hand.css` |
| toasts | `src/page/toast.js` (actors emit `ui.toast`) | `toast.*` in each `src/lines/*.js` | `styles/base.css` |
| the knocked-off toast as a body (kind `toast`) you can throw to the hand | `src/page/bread.js` (from `toast.js`; caught in `hand/behaviours/catch.js`) | `bread.*` in `src/lines/page.js`, `hand.toast`, `hand.toastEat` | inline |
| greeting typewriter | `src/page/greeting.js` | `greeting.hello` in `src/lines/page.js` | |
| banner fog; kiri flood and typed secrets | `src/page/fog.js` (draws only what changed: whole fog every `TUNE.fog.IDLE_MS`; anything new that shows in it must call `wake()`); `src/page/kiri.js` | `toast.fog` | `styles/fog.css` |
| the katana slits the fog; slashing 棚 opens the shelf | `src/page/slash.js` (on `blade.moved`, in `reactions.js`); `slit` in `fog.js`, `kiri.js` | `katana.tana` | inline |
| blind in the kiri flood: the hand gropes, a hole wiped by it and it sees you (blind-fog) | `src/actors/hand/behaviours/grope.js`; `sight()` / `blind()` / `unseen()` in `hand/index.js`; `flooded()` / `fogAt()` in `src/page/kiri.js`, injected via `hand.senses` in `reactions.js` | `hand.dark/grope/there/light` | |
| a ghost in the fog: the eaten old hand lingers in the banner fog, roams the kiri flood tapping cards, is bowed to by old hands, laid to rest by wiping | `src/page/ghost.js` (drawn through `overlay(fn, busy)` in `fog.js`, `kiri.js`; `wake()` in `fog.js` when it rises); `severed.salute` | `ghost.*`, `card.ghost`, `sev.ghost`, `toast.ghost` | inline |
| a card yanked or tugged goes long and thin and cracks (the stretch look); bite marks as a clip-path | `src/world/stretch.js`; `src/world/bite.js` | | inline |
| small shared maths (`clamp01`, `wrapA`) | `src/world/math.js` | | |
| the ledge that keeps the toast or the kept coin on your screen | `src/page/ledge.js` (used by `bread.js`, `coinbody.js`) | | |
| "are you still there?" (the pointer has not moved) and mouse circles | `src/actors/hand/idle.js` | | |
| the hand tower (three old hands climb and pull the arm out) | `src/actors/severed/tower.js`, `severed/behaviours/tower.js` | `sev.tower*` | inline |
| rock, paper, scissors between the arm and an old hand | `src/scenes/rps.js`, `src/actors/severed/behaviours/rps.js` | `hand.rps*`, `sev.rps*` | inline |
| say "hand": select the word and the hand pinches it off the page | `src/scenes/word.js` | `hand.word`, `hand.wordgot` | inline |
| Konami code: the grid cards fold into omikuji slips | `src/page/omikuji.js` | `fortune.slip`, `page.konami`, `card.omikuji` | inline |
| the basement trophy wall under the footer; the hand's diary (a phrasebook chapter, type kotoba) | `src/page/basement.js`; `src/page/diary.js` | `page.trophy*` | inline |
| page easter eggs: 1926 silent film, and the rest listed in its header | `src/page/eggs.js` | `page.*` | inline |
| secret console commands (`window.kiri`) and the note in the console | `src/core/commands.js` (`defineCommand`), `src/page/console.js` | | |
| theme, crazy mode, English only | `src/page/theme.js`, `crazy.js`, `language.js` | | `styles/base.css`, `crazy.css` |
| Surprise me, the omikuji slip, the secret × | `src/scenes/fortune.js` | `fortune.slip` in `src/lines/page.js` | `styles/omikuji.css` |
| the coin game; welcome back; scene runner | `src/scenes/coin.js`; `welcome-back.js`; `scene.js` | `hand.*`, `button.hi` | `styles/omikuji.css` |
| phrasebook menu, its drawings, the raid | `src/phrasebook/menu.js` (`CHAPTERS`), `figures.js`, `raid.js` | `src/lines/phrasebook.js` (`raid.*`) | `styles/phrasebook.css` |
| phrase-say: select a line in the open phrasebook, its owner says it beside the menu (or refuses a line you never heard) | `src/phrasebook/say.js` (heard: `phrasebook/heard.js`) | `card.notyet`, `katana.notyet`, `hand.notyet`, `sev.notyet`, `toast.sayNobody` in `src/lines/phrasebook.js` | inline |
| heard lines: the phrasebook writes out only lines heard on this browser (the rest blotted, When readable), a fading red ink dot on new ones; the diary fills the same way | `src/phrasebook/heard.js` (localStorage `kiripad-heard`, via `core/speech.js` `onSaid`), `ink.js` (blots, dots), `menu.js` | | inline |
| every tuning number and timing | `src/core/tune.js` (`TUNE`, `TIMING`) | | |
| test hooks (`window.__*`), `?debug` | `src/core/debug.js` | | |
| feed the search box: drop a card, a scrap or an old hand on it and it searches for it | `src/page/feed.js` (`body.dropped` in `reactions.js`; `cards.putBack`, `severed.notThere`) | `card.eaten`, `card.home`, `sev.notthere`, `search.gulp`, `search.spit`, `toast.scrap` | |
| the uprising: revenge, then the tower pulls the arm out (its hand flies off), an old hand sewn on the stump, then a truce (no more snatching) | `src/page/uprising.js` (counts the steps, `uprising.step` in `reactions.js`); `hand/behaviours/pulled.js`, `spent.js`, `truce.js`; `c.peace` in `lurk.js`, `old.js`; `severed` `cheer()` | `hand.flewOff`, `hand.spent`, `hand.truce`, `hand.tempted`, `toast.truce`, `sev.uprising` | inline |
| the stamp book: hold the header seal 3 s, a station-stamp card shows a red stamp per secret found (localStorage), a faint outline per one not; a new find thumps down | `src/page/stamps.js` (`STAMPS`; listens to existing events and `secret.found`) | `stamps.head`, `stamps.foot`, `stamps.full` in `src/lines/page.js` | inline |
| the tab title while you are away: the hand talks to you up there, a line every 2.6-3.5 s; calls you back, gets bored after 25 s, messes with your page after 90 s, despairs after 4 min; the icon is its 手; back, "there you are" and the page's title | `src/page/away.js` (`TUNE.away`, `TIMING.floor.title`, `clock.real.steady`; hook `__away`) | `page.away`, `page.awayBored`, `page.awayTease`, `page.awayLong`, `page.back` in `src/lines/page.js` | none |
| left unattended: away from the tab 20 s, the hand takes a grid card and chews it at the edge; pull it back bitten, or it goes to the basement | `src/actors/hand/behaviours/chew.js` (on `page.returned` from `src/page/away.js`, in `reactions.js`; `hand.pilfer`, `cards.takeOne`), `src/world/bite.js` (bite marks as a clip-path) | `hand.unattended`, `hand.unchewed`, `hand.gulp`, `card.chewed`, `card.bitten` | inline (clip-path) |
| keep the coin: after the coin game the coin stays on the page; thrown at the hand it is bitten ("fake.") and flicked back, on the shelf it beats any card, dropped in an empty slot it pays for that card | `src/page/coinbody.js` (from `scenes/coin.js` `keep()`), `src/actors/hand/behaviours/bite.js`, `hand/coin.js` (`take`), `actors/shelf.js` `snack()`, `cards.putBack(key, 'card.paid')` / `cards.spared` | `src/lines/coin.js`: `coin.*`, `hand.fake/fakeAgain/shelfCoin/paid`, `card.paid/spared` | inline |
| the stage (幕, type *maku*): a secret menu that plays every animation on demand, a ghost pointer doing your part; nothing counts as found or heard while it is up | `src/showcase/index.js` (menu, `setScene`, runner), `rig.js` (the ghost pointer), `acts/*.js` (one file per part); `core/rehearsal.js` | | `styles/showcase.css` (`VER` in index.js) |
| install order | `src/main.js` (`ORDER`) | | |

## How a frame runs

`core/clock.js` runs one loop. Inside a phase, callbacks run in registration order, which is install order (`src/main.js`).

```
frame(t): tab hidden -> return (resumes when shown)    no hasWork() true -> stop
          ms = min(250, t - last); acc += ms / 1000
  tick  input     page/tilt: the embroidery rolls with each card (as the last frame drew it); world/loop autoscroll
  step  (while acc >= DT, DT = 1/240 s)
        pose      world/loop: px, py, pa of every body
        forces    world/loop: root springs (+ shake torque draws); severed/gait: legs, upright torque, walk force
        joints    world/loop: the pointer joint target
        world     world/loop: b2.step
        impacts   world/shatter: drain world.hits (shatter)
        blasts    world/shatter: drain world.blasts (shove)
        bodies    world/loop: die, hot, root grip, 'card.strained', tear, settle
  tick  fx        world/fx: particles
        blade     world/cut: bleed, the blade's stroke (emits blade.moved, card.cutting, card.cut, card.stabbed)
        hand      actors/hand: the arm (pre-chain, the current behaviour's tick, post-chain, draw, sever check)
        severed   actors/severed: every cut-off hand (age, held check, behaviour tick, turn, draw)
        late      page/bread, page/coinbody: the ledge (page/ledge.js); put a new actor's per-frame work here too
  busy = any keepAwake()
  draw  bodies    world/loop: transforms, fades, speech.ride(world.bodies)
        bubbles   core/speech: layout()
  busy ? next frame : stop
```

In anything that runs in a frame, ask `core/view.js` for the scroll offset and the viewport (`viewX()`, `viewY()`, `viewW()`,
`viewH()`), not the browser: it reads them once per frame. `scrollX` or `clientWidth` asked after a style was written lays the page out
again each time (pitfalls.md 3b). When everything has settled the loop stops and the page asks for no frames; keep it that way.

| register with | signature | who uses it today |
|---|---|---|
| `clock.onStep(fn, phase)` | `fn()` per 1/240 s step | world/loop (pose, forces, joints, world, bodies), severed/gait (forces), world/shatter (impacts, blasts) |
| `clock.onTick(fn, phase)` | `fn(dt, ms)` per frame | page/tilt and world/loop (input), world/fx (fx), world/cut (blade), hand (hand), severed (severed), page/bread and page/coinbody (late) |
| `clock.onDraw(fn, phase)` | `fn(k)` per frame | world/loop (bodies), core/speech (bubbles), page/tilt (bubbles: one more look after the last frame) |
| `clock.hasWork(fn)` | may the loop start / run this frame | world/loop (bodies exist), world/fx (bits), hand, severed, shelf |
| `clock.keepAwake(fn)` | ask for another frame | world/loop (grab, root, die, say, awake bodies), world/fx, hand, severed, shelf |
| `clock.wake()` | start the loop if stopped and there is work | anything that just made work (a line said, a state set) |

The phases are fixed in `core/clock.js` (`STEP_PHASES`, `TICK_PHASES`, `DRAW_PHASES`); an unknown phase name throws.

## Commands

| command | what it does |
|---|---|
| `npm test` | the browser scenarios (Playwright, Chromium) on the modules, compared **strictly** with `tests/golden/` (about 9 min: prefer `ONLY`) |
| `ONLY="part of a name" npm test` | only the scenarios whose name contains the text |
| `npm run test:legacy` | the same scenarios on `?legacy` (`LEGACY=1`; until legacy.js is deleted). A scenario whose behaviour changed after the flip takes `legacy: false` and is skipped there |
| `UPDATE_GOLDEN=1 ONLY="..." npm run test:golden` | record (or re-record) the goldens of the matching scenarios from the modules; review `git diff tests/golden` (recipes.md 10) |
| `TRACE_MATCH=kind ONLY="..." npm test` | looser compare: same order of line lists and state changes, no times or texts |
| `SHOTS=1`, `HEADED=1` | screenshots to `tests/shots/` / a visible browser |
| `node --test tests/unit/*.test.js` | unit tests, plain node (core, the lines snapshot, hand behaviours, gait, cut geometry, hand drawing, styles split) |
| `UPDATE_SNAPSHOT=1 node --test tests/unit/<file>.test.js` | rewrite that test's snapshot from the modules: `tests/unit/lines.snapshot.json` (lines-snapshot), `tests/unit/fixtures/*.json` (cut-geometry, hand-draw, sev-gait); review the diff |
| `node scripts/lint-layers.mjs` | the layer rules, no timers or `performance.now` outside `src/core/`, no `window.__` outside `src/core/debug.js` |
| `npm run stamp` | pack `src/` into `dist/app.js` and bump its `?v=` in `index.html`. **After any change under `src/`**; commit both files (needs `npm ci` once) |
| `npm run stamp:check` | what CI runs: fails if `dist/app.js` is not what `src/` builds to |

A failing scenario writes the actual trace to `tests/shots/<group>--<name>.actual.json` and prints the first difference.
Open the page with `?debug` for a strict bus (an unknown event type throws; the scenarios always run with a strict bus) and `?debug=events` to log every emit.
`?debug=zones` draws the hand's trigger zones; `?dbg` (exactly that) logs release and impact speeds.

## The cache rule

GitHub Pages caches every file for 10 minutes on its own, so a new file next to an old one can break the page.

- Code: the page loads `/dist/app.js?v=N`, all of `src/` in one minified file. Run `npm run stamp` after any change under `src/` and commit `dist/app.js` and `index.html` with it (CI's `npm run stamp:check` fails otherwise). The tests run on `dist/app.js` too, so stamp before `npm test`. Merge conflict in either file: take any side, then stamp again.
- `projects.json` and `site.json` are asked for by the inline script in the head (`window.early`), so they arrive with the code, not after it; `page/directory.js` picks them up.
- Styles: the seven `<link rel="stylesheet" href="/styles/<name>.css?v=N">` in `index.html` are bumped **by hand**: change a stylesheet, bump its `?v=`.
- `styles/phrasebook.css` is loaded by `src/phrasebook/menu.js` with `?v=` + `VER`: bump `VER` there when that stylesheet changes.
