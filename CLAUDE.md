# universito

Project facts the code can't show. Keep it short; no code snippets or build order here (they go stale).

## What it is for

A touch toy in Spanish for the owner's young son, on a Pixel 8, with a parent beside him. He should meet real words
(supernova, galaxia) and see how the real things behave. Success: he plays without help, and says one of the words.

## Non-negotiables

- **The `kid-game` skill's rules apply:** no fail state, playable without reading, nothing flashes, grown-up controls
  behind a 3-second hold. `calma-*` in the self-test guards the flashing rule; fix the scene, not the limit.
- **What a scene shows must be true, or the grown-ups' text must say it is not** (scale, speed). Check every new fact at
  its source before writing it in `web/datos.js`.
- **No sound or voice until the owner picks better tools.** Earlier synthesised audio felt cheap to them.

## Working here

- Self-test: `./selftest.sh`. Run it before every commit; it must print `SELFTEST PASS`.
- Decisions go in `docs/DECISIONS.md` (reading taken — reason — how to change).
- Published text is in Spanish (voseo); everything internal is in English.
