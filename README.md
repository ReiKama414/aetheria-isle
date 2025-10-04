# Aetheria Isle

**English** · [繁體中文](./README.zh-TW.md)

> **A world beyond the waves** — a local, playable procedural 3D island slice: terrain, buildings, interiors, character, ocean, and audio built in code; no panoramas or video standing in for real-time 3D

<p align="center">
  <img src="./artifacts/aetheria-isle-preview.jpg" alt="Aetheria Isle — villa courtyard, ocean, and palm trees at golden hour" width="920" />
</p>

<p align="center">
  <a href="https://github.com/ReiKama414/aetheria-isle">Star</a>
  ·
  <a href="https://reikama414.vercel.app/">Portfolio</a>
  ·
  <a href="#quick-start">Quick start</a>
  ·
  <a href="#license--rights">License</a>
</p>

---

## Why

Walk a private island in the browser: villa, shore, pool, pier, and ridge paths — first person, third person, or free orbit — with Gerstner seas and time-of-day lighting.

## Highlights

- **Procedural world** — heightfield coast, main villa with walkable interiors, guest wings, gazebo, infinity pool, pier, and summit lookout
- **Layered ocean** — six Gerstner waves, depth-based color and foam, optional plane reflections, underwater fog and audio filtering
- **Three camera modes** — first person with pointer lock (and drag fallback), third person follow, home-page orbit and free explore
- **Time and quality** — Morning, Golden hour, Moonlight; Low / Medium / Ultra rebuild ocean density, shadows, reflections, and adaptive DPR
- **Regression tests** — fifteen Node tests for collision, doors, stairs, beach connectivity, and reflection state

## Tech stack

| Area | Choice |
| --- | --- |
| App | Vite 7 · React 19 · TypeScript |
| Scene | three.js · custom GLSL (ocean, caustics, sky) |
| State | Zustand |
| Physics | Heightfield · AABB · ramps · fixed substeps |
| Audio | Web Audio synthesis (waves, wind, birds, footsteps) |
| Fonts | Cormorant Garamond · DM Sans (bundled under `public/fonts/`) |

## Quick start

Node.js 22.12 or newer and a desktop browser with WebGL 2.

```bash
npm install
npm run dev
```

Open the [local dev server](http://127.0.0.1:5187/) (port **5187**, `strictPort` in `vite.config.ts` — change the port there if it is already taken).

```bash
npm test
npm run build
npm run preview
```

Ship `dist/` with any static HTTP server. Do not open the build via `file://`. No env vars; the app does not deploy itself or phone home.

## Controls

| Action | How |
| --- | --- |
| Enter island | **Enter Island** from the courtyard · **Explore** for free orbit |
| Move | WASD / arrows · **Shift** run · **Space** jump |
| Look | Click the world for pointer lock · **Esc** release · drag fallback if lock is denied |
| Interact | **F** doors and lounge chairs · doors also clickable |
| Swim | **C** dive in deep water · release to surface |
| UI | **H** hide chrome · **R** or **Return to courtyard** resets safe spawn |
| Cameras | Bottom-left: first / third / orbit · position preserved |
| Orbit | Left drag rotate · wheel zoom · right drag pan |
| Capture | Camera icon → PNG of the WebGL frame · best-view returns to island wide shot |
| Time & settings | Top-right time presets · volume, mute, quality, live stats |

Audio starts only after user gesture. The landing page is muted until Enter or Explore.

### One continuous indoor route

Courtyard → central arcade → wooden front door (**F**) → main hall → east stair (24 steps) → upper landing → east corridor → front balcony. No teleports along this path.

Ground floor: living, kitchen, island, dining, bath. Upstairs: two bedrooms, bath, corridor, sea balcony. South stone path to beach and pier; west to guest rooms and gazebo; northwest ridge to the summit platform.

## Scene and ocean

- ~350–380 m irregular heightfield mesh: beach, bays, rock shore, northwest cliffs, hills, seabed
- Six-layer Gerstner displacement plus procedural Fourier normal detail; distant LOD and filtering to limit shimmer
- 512² floating-point seabed height from the walkable terrain; foam driven by depth, wave height, time, and noise
- Fresnel, sun specular, sky reflection; Medium / Ultra add clipped off-screen plane reflections
- Shallow water shows seabed geometry, sparse coral, grass, instanced fish; animated caustics on seabed and pool floor
- Separate pool surface, smaller waves, dedicated reflection height, real pool floor and steps
- Palms, olives, cypress, flowers, rocks; wind foliage, clouds, birds, moon and stars
- Real-time sun and shadows; interior, terrace, and pool lights at night

## Quality and performance

| Mode | Ocean segments | DPR cap (approx.) | Shadows | Reflection |
| --- | --- | --- | --- | --- |
| Low | 160 × 160 | 0.85 | Off | Analytic sky |
| Medium | 260 × 260 | 1.35 | 2048² sun | 512² plane (throttled when still) |
| Ultra | 380 × 380 | 2 | 4096² sun | 1024² plane (throttled when still) |

Adaptive DPR steps down below ~28 FPS and recovers above ~55 FPS. Stats show FPS, draw calls, triangles, DPR, and main-thread CPU time; GPU timing is reported unavailable. **1080p 30/60 FPS and 1440p 60 FPS on RTX 5060 Ti are targets, not verified on that hardware.**

## Verification

See [VERIFICATION.md](./VERIFICATION.md) for the 2026-10-18 run log, browser walkthrough scope, and open QA items.

```bash
npm test   # 15 tests — coast, doors, stairs, collision recovery, reflection state, third-person camera
```

## Project structure

```text
src/
  app/                 React UI, WorldEngine, styles
  stores/              Zustand experience state
  camera/              Three camera modes, input, collision
  characters/          Segmented figure and procedural motion
  physics/             Heightfield, AABB, floors, ramps, substeps
  world/
    terrain/           Terrain, seabed data, caustics
    ocean/             Gerstner GLSL, pool, plane reflection
    buildings/         Architecture, interiors, doors, pier, paths
    vegetation/        Plants, rocks, underwater life, birds
    environment/       Sky, time, lights, clouds, moon and stars
  audio/               Web Audio ambience and footsteps
  utils/               Materials and static mesh batching
tests/                 Connectivity, collision, camera regressions
public/fonts/          Local fonts and SIL OFL license texts
public/models/         Optional GLB assets (e.g. explorer)
```

Development exposes `window.__aetheria` for local debugging; production builds do not.

## Third-party notices

This repository’s own code, shaders, and copy stay under the [license](#license--rights) below. Dependencies keep their own terms:

| Package / asset | Role |
| --- | --- |
| React · React DOM · Vite · Zustand · lucide-react | App shell and UI |
| three.js | WebGL renderer and examples (OrbitControls, Sky, Reflector, etc.) |
| TypeScript · tsx | Typecheck and Node tests |
| [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond) · [DM Sans](https://fonts.google.com/specimen/DM+Sans) | UI type, SIL Open Font License 1.1, files in `public/fonts/` |

Geometry, materials, and audio are generated in-project unless noted; no missing external model or audio URLs at runtime.

## Links

| | |
| --- | --- |
| Repository | [aetheria-isle](https://github.com/ReiKama414/aetheria-isle) |
| Author | [ReiKama414](https://github.com/ReiKama414) |
| Portfolio | [Personal site](https://reikama414.vercel.app/) |
| License text | [LICENSE](./LICENSE) |

## License / rights

Released under the [MIT License](./LICENSE). Copyright (c) 2026 ReiKama414.

- [GitHub](https://github.com/ReiKama414/aetheria-isle)
- [Personal site](https://reikama414.vercel.app/)
- [Full text](./LICENSE)

---

<sub>Procedural island explorer · ReiKama414 · 2026</sub>
