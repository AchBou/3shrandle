# 3shrandle 🫂

A LoLdle-style daily guessing game where the champions are your friends (3shrane + dle).
Every day there's a mystery friend, the same one for everybody. Guess friends and each trait comes back
🟩 correct, 🟧 partial/close or 🟥 wrong, with ↑↓ for numbers. Share your emoji grid in the group chat.

## Add or edit friends (back-office)

```bash
npm install
npm run dev
```

Open http://localhost:5173/#/admin and:

- **Friends**: add each friend with a name, nicknames (also accepted as guesses), a photo (auto-cropped to a small square), and their traits.
- **Attributes**: choose the columns of the game (Single / Multi / Number), their order, units and the "close within" range for numbers.
- **Settings**: the start date (puzzle #1) and the timezone in which the day changes.
- Use **Test** next to a friend to play a game where they are the answer. It's dev only and nothing is saved.

Everything is saved to `src/data/game.json` and `public/friends/`. The back-office only exists in
`npm run dev`, so it never gets published.

## Publish on GitHub Pages

1. Create a GitHub repository (e.g. `3shrandle`) and push this project to the `main` branch.
2. On GitHub, go to **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` runs the tests, builds and deploys to `https://<your-user>.github.io/<repo>/`.

So the workflow is: edit friends in the back-office, then `git commit` and `git push`, and the site updates about a minute later.

> Heads-up: the friends data ships with the website, so a curious friend could find the daily answer in
> the page source. It's a game between friends; don't put anything private in it.
> Adding or removing friends reshuffles the upcoming days.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Game + back-office at http://localhost:5173 |
| `npm test` | Unit tests (tile comparison, daily rotation) |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build locally |
