# Spelavond

A small server for party games where everyone plays on their own phone. First game: **De Bom**, 2 to 15 players, 25 puzzles.
It uses plain Node, with nothing to install or build.

## Install on unRAID

1. Unzip and copy the folder to `/mnt/user/appdata/spelavond`, so that `start.js` is at `/mnt/user/appdata/spelavond/start.js`.
2. Start it, either way:
   - **Compose Manager:** add a new stack and paste `docker-compose.yml`.
   - **unRAID terminal:**
     ```
     docker run -d --name spelavond --init --restart unless-stopped -p 2027:2027 -v /mnt/user/appdata/spelavond:/app -w /app node:22-alpine node start.js
     ```
3. Open `http://YOUR-UNRAID-IP:2027` on your phone. The first person to join is the host.
4. Everyone else scans the QR code. They must be on your normal Wi-Fi: guest networks often block access to the server.

Open the site by its IP address, not by a name only your computer knows, because the QR code copies the address you used.

## Updates

The server looks at GitHub every minute. A push to `main` is tested by GitHub; when the tests pass, that version moves to the
`stable` branch and your server installs it within a minute or so. It first tries the new version on the side, waits until no
game is going on, and goes back to the installed one if it breaks. Players stay in the lobby. The version is at the bottom of the lobby.

- If you ever make this repository private, the container needs a GitHub token: add `-e GITHUB_TOKEN=...` (fine-grained, this repository only, Contents: read-only).
- To stop updates, add `-e UPDATE_FROM=`.
- `media/` and `data/` on your server are never touched by an update. Files in your own `media/` win over those from GitHub.

## Play somewhere else, over the internet

With Nginx Proxy Manager, add a proxy host: your own (sub)domain, scheme `http`, your unRAID IP, port `2027`, and an SSL
certificate with Force SSL. Leave "Cache Assets" off. Nothing else is needed: WebSockets are not used.

Players from outside need the party code. The QR code in the lobby contains it, and it is shown next to it. It is also in
`data/code.txt` and in `docker logs spelavond`. To choose your own, change that file or add `-e PARTY_CODE=...`, then restart.
On your own network nobody needs a code. Your proxy must pass `X-Forwarded-For` or `X-Real-IP`, as Nginx Proxy Manager does.

## Try it alone

- `/oefenen` shows every puzzle with its rule underneath.
- `/?speler=2`, `/?speler=3` and so on act as extra players in one browser.

## Your own videos

Put `bom-uit.mp4` (defused) and `bom-boem.mp4` (boom) in `media/`. See `media/LEESMIJ.txt`. They are picked up at the start of the next round.

## The vault version

The earlier version, De Kluis, is kept as it was in the `kluis` branch.

## Add a puzzle

Add one file to `games/bom/puzzles/`, then push it. The game includes it in the draw by itself.

```js
import { el, stepper, tiles } from '../kit.js';
export default {
  title: 'Mijn puzzel',
  // Runs on the server. level is 1, 2 or 3. The answer never goes to a phone.
  make(r, level) { const n = r.int(1, 9); return { piece: { n }, clue: { plus: level }, answer: n + level }; },
  // What the player with the piece sees. Call ui.submit(answer).
  piece(p, ui) { ui.root.append(el(`<div class="pan"><div class="bigword">${p.n}</div></div>`)); stepper(ui.root, ui, { min: 0, max: 20 }); },
  // What the helper sees on another phone.
  clue: (c) => ({ ask: 'Vraag: welk getal zie je?', html: tiles([['Doe erbij', `${c.plus}`]]) }),
};
```

New words for "Verboden woorden" go in the list at the top of `puzzles/words.js`.

## Add a game

Make a folder `games/<name>/` with:

- `server.js`: exports `name`, `desc`, `color`, `min`, `max`, `settings` and `create(ctx)`. `create` returns `view(player)`, `action(player, data, isHost)`, and optionally `left(id)`, `offline(id)` and `stop()`.
- `client.js`: exports `start(app, api)`, which returns `update(view)` and `leave()`.

It then shows up on the game picker. `games/bom` is the working example.

## Test

`node test/run.js` checks all puzzles and plays full games with robots.

## Host code

The host can set a fixed code in the lobby ("Mijn spelleiderscode instellen"). Anyone who types it when joining, or under "Spelleider worden", is the host, from anywhere. It is kept in `data/host.txt`; delete that file and restart if you forgot it.

## Own photos and videos

The host picks a game and adds them from a phone under "Eigen foto of video". They are kept in `media/` on the server, never on GitHub. A game lists its places in `media: [{ id, label }]`.

## De Bedrieger

Impostor game, 3 to 15 players: everyone gets the secret word except the impostor. Add words in `games/bedrieger/words.js`, or let the host type their own list in the settings.

## Wie van ons?

"Who's most likely to", 3 to 15 players: everyone votes in secret, and a vote for the most chosen person earns 1 point. Add questions in `games/wievanons/questions.js`, or let the host type their own. The theme `pittig` is left out of the mix.

With the imposter on (the default), one player gets a look-alike question from `games/wievanons/pairs.js`. After the answers are shown, everyone votes on who that was: 1 point for a right vote, 2 for an imposter who gets away.
