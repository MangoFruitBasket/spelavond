# Spelavond

Party games in the browser, everyone on their own phone, hosted on an unRAID server. Plain Node 20+, no dependencies, no build step. Keep it that way.

- Game text is Dutch. Code, comments and docs are English.
- `games/vault/puzzles/<id>.js` is one puzzle: `make` (server, keeps the answer), `piece` (owner's phone), `clue` (another player's phone).
- Rules for puzzles: the two players must talk back and forth, controls stay simple, and anything you hear must also be visible.
- For a new puzzle, add a solver to `test/puzzles.js` that uses only what the two players can see.
- Run `node test/run.js` before every push. `/oefenen?p=<id>&niveau=3` shows one puzzle.
- A push to `main` goes live by itself: tests, then `stable`, then `start.js` on the server.
