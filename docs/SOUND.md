# Sound

All of it is synthesised in `app/sound.js`. No audio files, no libraries, no borrowed tunes.

## Direction

A night city that is also a network. Two materials, always together:

- **The street**: filtered noise for air, grit, wood blocks, impacts; a 3-3-2 pulse with an Afro-futurist lean.
- **The grid**: glassy FM bells, detuned saws, short square glitches, a little echo and a small room.

Rules:

1. **Warnings first.** `windup` is two hard rising tritone pulses (three fast ticks for a shot). Nothing else may sound like it.
2. **Good rises, bad falls.** Rewards climb in pitch; damage, misses and costs drop.
3. **Weight tells value.** Movement and taps are tiny; counters are sharp; an Ultima takes the whole room and the music steps back.
4. **Phone speakers.** A high-pass at 100 Hz, and every low sound has harmonics above 150 Hz.
5. **Never harsh.** A limiter and a soft clip sit on the output.

## API

```js
import { createSound } from './sound.js';
const sound = createSound();          // silent until unlock()
addEventListener('pointerdown', () => sound.unlock());
addEventListener('keydown', () => sound.unlock());
sound.setEnabled(!!S.snd);
sound.play('hit');
sound.play(v.type, v);                // a rules event can be passed straight through
sound.music('map');                   // null fades out
```

- `play(name, opts)`: unknown names are ignored. `opts.when` delays to an audio-clock time.
- `play('chargeLoop')` returns `{ stop() }`; `play('chargeStop')` does the same. It ends by itself after 6 s.
- `music(name, { fade })`: crossfades. Asking for the track already playing does nothing.
- `names`: every effect and track name.
- `createSound({ context })`: use a given context. With an `OfflineAudioContext`, `music(name, { at, until })` writes the whole stretch at once.
- A hidden page stops scheduling and suspends audio; the loop restarts when the page returns.

## Music

| Name | When | Feel |
|---|---|---|
| `title` | Courier creator, first launch | 84 bpm, slow and wide |
| `map` | Map, garage, scripts, album, trader | 100 bpm, walking stride, calm |
| `battle` | Battle and duel | 138 bpm, driving |
| `boss` | Hex-Wall boss battle | 150 bpm, grinding, siren |
| `victory` | Result card, won | Plays once |
| `defeat` | Result card, lost | Plays once |

## Effects

| Name | When |
|---|---|
| `tap` | Buttons, menu, sound toggle, picking a part or look |
| `back` | Back, closing a sheet |
| `error` | Not enough RAM, still recharging, no target (`noCharge`, `cooling`, `noTarget`) |
| `step` | Courier's footfall on the map (a few a second at most) |
| `pickup` | Data Node spun, Bits or Scripts collected while walking |
| `notify` | Trader arrives, Wi-Fi Terminal found, jacked in |
| `detect` | A Hexling comes within reach |
| `scanLock` | Scanner view finds the Hexling |
| `boot` (`i`) | Each line of the jack-in screen |
| `battleStart` | Battle or duel begins |
| `ramReady` | RAM has filled enough for a Script |
| `move` | Your move on the grid (`moved`) |
| `projectile`, `beam`, `area`, `heal`, `shield`, `summon` | A Script by family. `play('played', { card })` or `play('skill', { card })` picks it |
| `blaster` (`level` 0, 1, 2) | Shot fired (`thrown`) |
| `chargeLoop`, `chargeStop` | While the blaster button is held |
| `chargeReady` (`level` 1, 2) | A charge level is reached (`charged`) |
| `hit` / `hurt` | You damage it / it damages you |
| `crack` / `break` | A tile cracks / breaks |
| `partBreak` | A Digitar part breaks (`broke` with `slot`) |
| `windup` (`shot`) | An enemy is about to attack |
| `enemyAttack`, `enemyShot` | The attack lands (`attack`), a shot leaves (`fire`) |
| `blocked`, `jam`, `interrupt` | Shot blocked, jammed, attack cancelled |
| `counter`, `combo` | Bonus hit (`bonus`) |
| `overdraw` | Health paid for missing RAM |
| `stun`, `freeze`, `pull` | Status on either side (`status`, `pull`) |
| `fork`, `decoy`, `pop` | Copies and decoys appear, or vanish |
| `dazed` | A Hexling can now be captured |
| `delete` | A Hexling is destroyed (`down`, not caught) |
| `ultimaReady` | Ultima charge is full (`ultready`) |
| `ultima` (`card` or `id` 0 to 9) | Ultima cast; the hit lands at 0.45 s with the rules' wind-up. Each of the ten in `core/ultimas.js` has its own key and signature run. `ultfire` and `ultmark` are silent; `ultEmpty` and `ultNone` sound as `error` |
| `captureThrow` | Debug Script thrown (`capture`) |
| `lockHit` (`ring` 1 to 3), `lockMiss` | Capture ring tapped in or out of the gold, or it vanished |
| `lockPerfect` | All three rings locked (use instead of the third `lockHit`) |
| `captureSuccess`, `breakFree` | Caught (`down` with `caught`) / escaped (`broke` without `slot`) |
| `victory`, `defeat` | Short flourishes. On the result card use the music stings instead, not both |
| `levelUp` | Level or Script level gained |
| `forge` | A Script forged or crafted |

## In the game

`app/main.js` passes battle events straight through, sets the track in `show()` and runs the charge loop and footsteps.
`ramReady` is not used yet.
