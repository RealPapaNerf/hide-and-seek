# Hide and seek

Online 3D hide and seek. One wheel picks the seeker, another picks the map, everyone else hides.

**Play:** https://realpapanerf.github.io/hide-and-seek/

- **Host a game** gives you a four-letter code. Tap it to send an invite link.
- Friends open the link, or type the code, and press **Join**. No account needed.
- The host picks the map (or Random) and presses **Start game**. Keep the host's tab open: the game runs on it.

Hiders get 60 seconds, then the seeker has 5 minutes. The seeker jumps about four times as high. Once you're found (or if you join mid-round) you fly around and watch: move where you look, Space or E up, Q down, Shift for speed.

Move with WASD or the arrow keys and drag to look; Space jumps, and swims up in the pool. Phones get a joystick and a jump button.

## How it works

Plain files, no build step. `npm start` serves it on port 5190.

| File | What it does |
| --- | --- |
| `js/game.js` | Menu, lobby, rounds, drawing. The host's browser referees |
| `js/net.js` | Finds players through public Nostr relays (trystero), then connects them directly |
| `js/pick.js` | Seeker picks and invite codes |
| `js/world.js` | The seven rooms, wall shelves, hiding places |
| `js/yard.js`, `js/moms-home.js` | Mom's Home, from Frag Zone's Old Yard |
| `js/physics.js` | Moving, jumping, climbing, swimming |

Bump `VERSION` in `js/net.js` when messages or maps change, so mismatched tabs are told to reload.

`npm test` needs Playwright. `smoke.mjs` explores every map with the real physics and fails if a hider cannot reach a shelf or hiding place; `online.mjs` plays rounds between three browsers over the real relays.

Connections use STUN only. Two very strict networks (some mobile and workplace ones) may fail to connect; that would need a paid TURN relay.
