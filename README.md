# Oddwater

A psychedelic living fishtank for day 1 of [Advent of AI Slop](https://advent-of-slop.quesma.com).

**[Swim into the aquarium](https://monikabzajac.github.io/advent-of-slop-01-living-fishtank/)**

24 luminous fish, drifting jellyfish, and a spiraling cosmic reef, drawn live with Canvas 2D. Click or tap the water to drop stardust food; fish swim toward it. Stir a vortex, cycle three palettes, or turn on the quiet synthesized ambient drone.

## Controls

- Click/tap the water or **F**: feed the fish.
- **V**: stir a vortex.
- **C**: change palette.
- **Space**: pause/resume. Buttons also work with the keyboard.
- Speaker: opt into ambient audio. Expand: fullscreen where supported.

Reduced-motion preferences start the tank paused. Audio starts muted. Switching tabs pauses simulation work and fades audio. Everything runs in the browser; no keys, accounts, or server needed. Google Fonts has local font fallbacks.

## Develop

```sh
pnpm install
pnpm dev
pnpm build
```

Vite + TypeScript. `pnpm build` typechecks and creates `dist/`. Every push to `main` builds and publishes through the GitHub Pages Actions workflow. See [AGENTS.md](AGENTS.md) for entry requirements.
