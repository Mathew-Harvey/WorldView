# WorldView

Browser-based spatial intelligence viewer and geospatial surveillance simulator. Renders a photorealistic 3D globe with live aircraft tracking, satellite orbits, simulated vehicle traffic, and public CCTV camera feeds — all with switchable post-processing shader modes.

## Features

- **3D Globe** — CesiumJS with Google Photorealistic 3D Tiles, atmosphere, day/night cycle
- **Live Aircraft** — OpenSky Network real-time tracking with military flight detection
- **Satellite Orbits** — CelesTrak TLE data propagated via SGP4 (satellite.js)
- **Vehicle Flow** — GPU-simulated traffic particles along road networks
- **CCTV Cameras** — TxDOT public camera positions (Austin, TX)
- **Shader Modes** — Night Vision (NVG), FLIR Thermal, CRT Terminal, Anime Cel-Shade
- **God Mode** — Panoptic overlay activating all detection systems simultaneously
- **HUD** — Camera info, UTC clock, compass, reticle, layer/object counters

## Quick Start

```bash
npm install
npm run dev
```

## API Keys

Set these before running:

1. **Cesium Ion** — Edit `src/globe.js` and replace `YOUR_CESIUM_ION_TOKEN`
2. **Google Maps** — Enable Map Tiles API in Google Cloud Console (optional, for photorealistic tiles)

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `1-5` | Switch shader mode (Standard, NVG, FLIR, CRT, Anime) |
| `G` | Toggle God Mode |
| `F` | Toggle fullscreen |
| `L` | Toggle control panel |
| `Esc` | Close info panel |

## Build

```bash
npm run build    # Production build to dist/
npm run preview  # Preview production build
```

## Tech Stack

- CesiumJS — 3D globe and tile rendering
- satellite.js — SGP4 orbit propagation
- Vite — Build tool and dev server
- GLSL — Custom post-processing shaders
