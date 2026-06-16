# 🐍 Snake Game

A pure front-end Snake game built with TypeScript and Canvas, bundled with Vite.

## Features

- **Keyboard controls** — Arrow keys or WASD to move, Space to pause/resume
- **Mobile support** — On-screen D-pad for touch devices
- **Auto speed-up** — Snake accelerates every 5 food items
- **High score** — Persisted in `localStorage`
- **Visual polish** — Gradient snake body, snake eyes, food glow, pause overlay

## Quick Start

```bash
npm install
npm run dev
```

Open the URL shown by Vite (default `http://localhost:5173`).

## Build

```bash
npm run build
npm run preview
```

## How to Play

| Key | Action |
|-----|--------|
| ↑ / W | Move up |
| ↓ / S | Move down |
| ← / A | Move left |
| → / D | Move right |
| Space | Pause / Resume |

On mobile, use the on-screen directional buttons.

## Tech Stack

- **TypeScript** — Game logic and rendering
- **Canvas 2D** — Graphics
- **Vite** — Dev server and bundler
- Zero runtime dependencies
