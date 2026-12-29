# Math Ball Fighting Game — Plan

Big numbers and functions are balls. The **defender** (a number) sits in the middle of the arena.
The **attacker** (a number or a function) bounces off it, and every hit does the attacker's current
value as damage. Inspired by the "number vs number" Shorts genre, with our own look.

Route: `/math_ball_fighting` · Template: `templates/math_ball_fighting.html` ·
Code: `static/js/math_ball_fighting/`

## Matchup rules
- **Defender** is always a **number**. Functions can never defend.
- **Attacker** is a number or a function. Function vs function is not allowed.
- Any valid pairing can be picked freely. No ladder, nothing to unlock.
- A bigger (or equal) attacker one-shots: 1 vs 1 is a one-hit KO.
- **Number attackers do fixed damage** every hit and never grow.
- **Function attackers** start at input 1 and go up by one each hit: TREE(1) → TREE(2) → TREE(3).
  The label animates when it changes.
- **No timer.** A fight lasts until the defender reaches 0 health or the player leaves.
  1 vs Googol is legal and really takes 10¹⁰⁰ hits. Up to the player.

## Long fights
- HUD shows the hit counter and remaining health (exact while it fits, then a formula such as
  `Googolplex − 37`).
- **Hits to KO** plus a time estimate at the current pace, with a heat-death comparison
  when it gets silly (the universe has about 10¹⁰⁰ years before heat death).
- Watch mode has a speed control: 1×, 4×, 16×, 64×.

## Modes
- **Watch:** both balls run themselves. The attacker falls toward the defender, bounces off
  it and the walls with a little random deflection. Every touch is a hit.
- **Fight:** the player controls the attacker.
  - PC: WASD / arrow keys move with momentum, Space dashes.
  - Mobile: virtual joystick (bottom-left, appears where you touch) and a dash button (bottom-right).
  - Hit speed changes the feel (shake, size of effects) but never the damage.
- **Defender** is passive and stays in the center by default. Option **"Defender wanders"** makes it
  drift randomly and bounce off walls, in both modes. It never attacks.

## Roster
- Phase 1 numbers: 1, 2, 3, 5, 7, 10, 12, 42, 100, 1,000
- Phase 2 numbers: Million, Billion, Googol, Googolplex
- Later numbers: Skewes, Googolplexplex, Moser, Graham's, TREE(3), SCG(13), Loader's, Rayo's, BIG FOOT
  (Skewes's number, about 10^10^10^34, is bigger than a googolplex, so it lands in Phase 3)
- Functions (added over time): n+1, 2n, n², n!, 10ⁿ, Ackermann A(n,n), Graham G(n), TREE(n),
  BB(n), Rayo(n)
- Values are exact BigInts under 1,000 digits, then magnitudes from the shared
  `static/js/bignum/magnitude.js` (same {L, t} convention as Numbers VS. Operations' engine;
  that game still uses its own copy). Ball size comes from rank among the numbers.
- Later phases can pull extra names and ordering from `static/data/numbers_vs_operations/named_numbers.json`.

## Textures — our own designs, drawn from each number's math
Shader-drawn (animated, react to hits, no art files). Painted art can override any ball later.

| Ball | Design |
|---|---|
| 1 | Glowing iridescent pearl |
| 2 | Two-tone binary marble with a glowing seam and flickering bits |
| 3 | Three-color swirl |
| 5 | Emerald five-petal facets with gold veins |
| 7 | Seven rainbow bands |
| 10 | Bronze dial with 10 glowing notches |
| 12 | Clock face with 12 ticks and moving hands |
| 42 | Nebula orb with stars |
| 100 | 10×10 grid of lamps |
| 1,000 | Mosaic of 1,000 gold and silver tiles |
| Googol | Spiral of 100 glowing zeros |
| Googolplex | A galaxy inside the ball |
| Skewes | Ulam prime spiral |
| Moser | Nested triangles / squares / circles (Steinhaus–Moser notation) |
| Graham's | Spinning wireframe hypercube with ↑↑↑ runes |
| TREE(n) | Crystal orb with branching trees inside, **n node colors**, purple-teal swirl rim, banner label |
| Rayo | Dark crimson scales engraved with ∀ ∃ ∈ ¬, one slit eye that tracks the attacker, scales crack to light |
| SCG / Loader / BB | Graph network / lambda-calculus glyphs / Turing tape |
| Functions | Metallic ring with the formula engraved and a live input label |

Defenders show glowing cracks as health drops.

## Impact visuals
Level is driven by **damage size**, not percent of health. The KO hit adds one level and slow motion.
Effects stack.

| Level | Damage | Effect |
|---|---|---|
| 0 | 1–9 | Spark pop, squash |
| 1 | 10–999 | Shockwave ring, light shake, floating damage number |
| 2 | up to 10¹⁵ | Flash, hit-stop, debris |
| 3 | up to Googol | Color fringing, lightning arcs |
| 4 | up to Googolplex | Glass shatter (rainbow-edged screen shards) |
| 5 | Moser / up-arrows | Spiral warp |
| 6 | Graham's | Kaleidoscope + frame-feedback trails |
| 7 | TREE / SCG | Datamosh glitch blocks, checkerboard fragments, screen tearing |
| 8 | Uncomputable | Fever-dream merge: textures melt into each other, color-flip flashes, reality tears |

- Tech: three.js r128 (same CDN as the other games), orthographic camera, 2D shader-drawn balls,
  full-screen shader passes for levels 3+.
- **Calm effects** toggle (default on with `prefers-reduced-motion`). Flashes capped at 3 per second.
- At high Watch speeds, effects are throttled.

## Build order
1. ✅ **Phase 1:** numbers 1–1,000 with exact BigInt math, Watch + Fight modes, matchup picker,
   joystick, wander option, speed control, hits-to-KO estimate, impact levels 0–2,
   textures for the starting balls. 1 vs 1 one-shot works.
2. ✅ **Phase 2:** Million, Billion, Googol, Googolplex, functions n+1, 2n, n², n!, 10ⁿ with live labels,
   shared magnitude module, exact hits-to-K.O. solver for functions, "Googol − 37" / "0.000…%" health text,
   post-processing pass, levels 3 (colour fringing, lightning) and 4 (glass shatter, flying shards).
3. ✅ **Phase 3:** Skewes (Ulam prime spiral), Googolplexplex (galaxy of galaxies), Moser (nested shapes),
   Graham's (spinning tesseract), functions Ackermann A(n,n) and Graham's sequence G(n).
   New "up-arrow" value kind 10↑^a x where the arrow count is itself a value, so Graham's number is
   G(64) nested 64 deep and G(n) vs Graham's number really takes 64 hits.
   Levels 5 (spiral warp + vortex) and 6 (kaleidoscope + frame-feedback trails).
4. ✅ **Phase 4:** TREE(3), SCG(13), Loader's number, Rayo's number, BIG FOOT; functions TREE(n) and BB(n).
   Growth-class values (TREE < SCG < Loader < Busy Beaver < Rayo < BIG FOOT) for numbers past any
   up-arrow description. Showcase designs: TREE (crystal orb, glowing tree with n seed colours, purple-teal
   rim) and Rayo (crimson scales engraved with ∀ ∃ ∈ ¬, a slit eye that tracks its opponent).
   Uncomputable balls flicker and tear. Levels 7 (datamosh: jumping, smearing and checkerboard blocks,
   tearing) and 8 (fever dream: the screen flows, drips, mirrors into itself and shifts hue); K.O.s reach 9.
   - BB(1)–BB(5) are exact and BB(6) > 2↑↑↑5; from BB(7) on the game uses a labelled guess.
   - Rayo(n) was left out: its values are unknown and it stays tiny for thousands of hits.
   - Added after: Oblivion (black hole) and Utter Oblivion (endless tunnel of rings), Jonathan Bowers'
     numbers ranked above BIG FOOT. Their fact cards say they are not precisely defined.
   - Added after: functions SSCG(n) (SSCG(1) = 5, SSCG(2) ≈ 3 × 2^(3 × 2⁹⁵), SSCG(3) past TREE(3)) and SCG(n).
     SCG(n) is only known to lie between SSCG(n) and SSCG(4n+3); the game guesses SSCG(2n+1) and labels it.
   - Added after: the functions behind the existing numbers - Tetration 10↑↑n (towers like googolplex and
     Skewes), up-arrows 3↑ⁿ3 (3↑↑↑↑3 = G(1)), Steinhaus-Moser Circle(n) (Circle(2) = mega), Loader's Dⁿ(99)
     (D⁵(99) = Loader's number), Rayo(n) and FOOT(n). Rayo(n), FOOT(n) and D¹–D⁴(99) are labelled guesses;
     Rayo(n) vs Rayo's number really takes a googol hits.
   - Added after: SSCG(3) as a number, and Fish number 7 (= F₇⁶³(10¹⁰⁰), a school of 63 glowing fish) with its
     function F₇ⁿ(10¹⁰⁰), which wins on hit 63. Fish 7 is placed above Rayo's number (one F₇ application already
     reaches Rayo(10¹⁰⁰)) and below BIG FOOT; the fact card says the comparison isn't proven.
   - Added after: the Large Number Garden Number (= f¹⁰(10↑¹⁰10), a night garden with 10 blooming flowers),
     ranked above BIG FOOT and below Oblivion, with its function fⁿ(10↑¹⁰10) that wins on hit 10.
     f¹ to f⁹ are placed just below it, a labelled guess.
   - Added after: Gotchrognathicus = (Rayo's number ^ Rayo's number) × Rayo's number (black-crimson scales
     with three tracking slit eyes laid out like R^R × R). It sits just above Rayo's number and below Fish 7:
     growth-class values got an optional tie-break, since it beats Rayo(10¹⁰⁰) but Rayo(10¹⁰⁰ + a few
     symbols) beats it. Rayo's number attacking it needs exactly Rayo's number ^ Rayo's number hits.
   - Added after: Numbers - every number ball in the game added up (Infinity and every fictional number
     too), plus all of them multiplied together, then raised to its own power, tetrated, pentated and
     hexated by itself (P^P, E↑↑E, T↑↑↑T, Q↑↑↑↑Q). The sum alone passes the biggest fictional number, so it
     gets its own growth class (3000) above them, with n = 6 build steps, leaving room for numbers built
     on top of it. Nothing can take it down ("forever"). Texture: glowing digits and + × ^ ↑ signs pouring
     into a white-hot core. Picker category "Beyond every number", after the fictional numbers.
   - Added after: Heavenly Angel God Infinity, built from Numbers (N): a tower of N's N tall, built again
     N times, plus N's multiplied together N times raised to N's N times, then the same pattern with
     tetration, pentation and hexation. Class 3000 at n = 12 (six steps past Numbers), beating Numbers and
     everything else. Texture: golden heaven light with rays, a halo, flapping feathered wings and a
     glowing ∞. Anything in class 3000+ goes in the "Beyond every number" picker category.
   - Added after: the REX function. It climbs the operation ladder one rung per hit, starting from 75:
     REX(n) = (REX(n-1) op_n REX(n-1)) × 75, through every named operation (94 rungs): the named
     hyperoperations addition ... decation, undecation ... vigintation, trigintation, centation, chiliation,
     myriation (10,000th), then the named operations past them from demonin.com's "Hyperoperator Names"
     list: megation (f_ω), expansion, explosion, detonation, ... megamegamegamegation, gammation (f_Γ0,
     where that naming scheme ends). Then it keeps gammating.
     REX(1) = 11,250, REX(2) = 9,492,187,500, REX(3) = about 10^(9.47 × 10¹⁰); hyperoperation h is stored
     as 10 ↑^(h-1) 3.25 (REX(5) just passes G(1)); megation uses the previous REX as its arrow count
     (passes Moser's number and G(2) on hit 25); expansion on (hit 26, past Graham's number) is a new
     class 0.5 between Graham's number and TREE(3), ordered by rung.
     Texture: a golden ladder on purple scales, one more lit rung per hit with its sign (+ × ^ ↑↑...),
     cyan ω rungs past the hyperoperations, and a crown at gammation.
   - Added after: Infinity (∞, a glowing lemniscate) and 2,645 fictional numbers from the Fictional Googology
     Wiki (static/data/math_ball_fighting/fictional.json, names only, CC BY-SA credit in the menu). Of the
     category's 2,697 entries, 30 were not numbers (user pages, templates, categories) and 22 were left out as
     not kid-friendly (word filter + a full read-through). Fictional numbers all beat Infinity; between
     themselves, the bigger one wins (see the size-order note below). They share one shader with 8 looks seeded by the name, load
     after the page opens, and appear in a searchable, paged picker section with lazily rendered previews.
     Real numbers can never beat Infinity: the HUD shows ∞ hits and "forever".
   - Picker + performance pass: one browser for both slots (tap Attacker or Defender at the top, then a
     ball), collapsible categories with counts (Small, Big, Giant, Beyond Graham's, Infinity, Functions,
     Fictional A-Z), Expand all / Collapse all, search across everything, filter chips, and Surprise me.
     Functions are hidden while choosing a defender. Ball pictures are drawn 256 at a time into sprite
     sheets (render.js renderSheet) and cached in IndexedDB with the fictional list (sheets.js), keyed by
     a fingerprint of the shaders, so repeat visits load every picture instantly; expanding all ~2,700
     tiles takes about 50 ms.
   - Size order for fictional numbers (scripts/build_mbf_fictional.py): wiki creation order was wrong
     36% of the time against the wiki's own comparisons, so the list is now ordered by size. The script
     reads every page's "larger / smaller / equal numbers" infobox links (~14,000, through redirects and
     numbers outside the game) and fits one Bradley-Terry size score per number; it agrees with 84% of the
     direct comparisons (the wiki contradicts itself, so 100% is impossible). Numbers with no comparisons
     are placed by their wiki class (158) or guessed at the middle (516), and the fact card says which.
     Fights: the bigger score wins; a gap under 1 takes up to 10 hits (closer = more hits), the 336 pairs
     the wiki calls equal take 10 hits either way, and a smaller number can never win. Fictional balls
     are drawn a little bigger the higher their size rank.
5. Phase 5:
   - BB(6) as a number (Busy Beaver 6, proven in 2025 to be more than 2↑↑↑5): the same value as the
     BB(n) function's 6th hit, between googolplexplex and Moser's number. Tape texture with a gold aura.
   - "Defender fights back" option (menu toggle, set before the fight; changing it restarts). Every
     ~2.5-3 s the defender winds up a visible telegraph and fires its own named attack (defense.js);
     each attack lands at most one hit, doing the defender's value as damage. A number attacker's health
     is its value; a function attacker's health is its current value f(n), so it toughens as it climbs;
     fictional vs fictional uses the close-fight rule the other way (fight.js createCounter). The
     attacker gets a health bar, gets knocked back when hit, and can be K.O.'d (its own K.O. card).
     Attack kinds: beams (from points on the ball), projectile volleys (fans, rings, homing), limited-range
     shockwaves, lightning, and a column of light from the sky. Rayo's Number fires an EYE BEAM from its
     eye and Gotchrognathicus a TRIPLE EYE BEAM, one from each eye; every real number has its own attack
     (e.g. Pearl Shot, Ten-Shot Ring, Googol Wave, BIG STOMP, Digit Storm, HEAVENLY SMITE) and fictional
     numbers get one of four by name. Fight mode locks the aim ~0.3 s before firing so you can dodge;
     Watch mode aims at the last moment and leads the target.
   - Sound was built (commit 480202f) and then removed: not wanted. audio.js is in git history.
   - Added after: 10^60^10^10^10^10^10^10^10 (power tower between Googolplexplex and BB(6), stored as `{L: 9, t: 1.000000001}`
     with stacked-strata shader), BB(745) (class 10 at n = 745, between Loader's number and Rayo's number; dual-tape ZFC
     shader; BB(n) hits it on hit 745), the FOOT extensions INSANE FOOT, HYPER FOOT, ULTRA FOOT and OMNI FOOT (class 12 at
     n = 2..5 above BIG FOOT, escalating footprint shaders and stomp waves), Little Bigeddon (class 12.2, between OMNI FOOT
     and Large Number Garden Number, cracked obsidian logic-ring shader), and Ultimate Oblivion from HaydenTheGoogologist2009
     (class 15, above Utter Oblivion, nested mini-black-hole meta-tunnel shader).
   - Added after: Rayo*(RAYO) = Rayo(Rayo(10¹⁰⁰)) (same as Rayo's number, but with Rayo's number symbols instead of a googol;
     class 11 with n = MBF.RAYO, between Gotchrognathicus and Fish number 7; recursive golden eye-in-eye shader).
   - Shorts (9:16) layout, Calm-effects tuning, polish.
