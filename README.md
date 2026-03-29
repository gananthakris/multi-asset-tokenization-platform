# Multi Asset Beach World

This app is a desktop-first Vite + React + Three.js experience that turns a multi-asset demo into a single explorable beach world.

## What it does

- Loads the beach environment from `.spz` Gaussian splat scans.
- Uses the lightweight splat first, then upgrades to the main high-detail scan on fine-pointer desktop devices.
- Falls back to the panoramic beach background if the splat world fails.
- Places four existing asset stories into the environment as in-world stops:
  - Lantern Path
  - Villa Porch
  - Lounge Cluster
  - Shoreline View
- Opens a Genie panel for each stop using Gemini via `VITE_GEMINI_API_KEY`.

## World assets

Stable public world files:

- `public/world/beach-world-lite.spz`
- `public/world/beach-world-main.spz`

Source captures are still available in the original `World/` folder.

## Controls

Desktop / fine pointer:

- Click `Enter World`
- `W`, `A`, `S`, `D` to move
- Mouse look to steer
- `E` near a stop to interact
- `Esc` to release pointer lock

Mobile / coarse pointer:

- Guided stop mode is used instead of free walking
- Use the stop chips to jump to each viewpoint

## Fallback behavior

The runtime uses these states:

1. Poster / loading state while the scene boots
2. Interactive lite splat world
3. High-detail splat upgrade when available
4. Panorama fallback mode if splat loading fails

If the main splat fails, the app remains on the lite splat.
If both splats fail, the app still runs with the beach panorama and hotspot UI.

## Local development

Install dependencies:

```bash
npm install
```

Run the dev server:

```bash
npm run dev
```

Build:

```bash
npm run build
```

Lint:

```bash
npm run lint
```

## Environment

Create `.env` with:

```bash
VITE_GEMINI_API_KEY=your_key_here
```

Without a valid Gemini key, the beach world still loads, but Genie responses will fall back to a connection error message.

## Performance expectations

- The main SPZ scene is intended for desktop and laptop hardware first.
- Mobile devices use the guided experience and should not be expected to match desktop detail or interaction smoothness.
- The canvas runs with antialiasing disabled because Spark recommends that for splat rendering performance.
