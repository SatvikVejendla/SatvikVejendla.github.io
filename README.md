# Satvik Vejendla — Portfolio

A portfolio you fly over. The whole site is one GPU package rendered in
three.js: an iridescent die, six HBM stacks, a substrate ringed with
capacitors, and a board whose copper runs out to gold edge fingers. Every part
of the résumé lives in a block of that silicon, and the block you're reading
**heats up**: its own circuitry glows, ember to white-hot.

## Rooms, not a scroll

There is no long page. The site is seven full-screen rooms, each a camera pose
over the package with its own composition:

| Room      | On the die         | Composition                                              |
| --------- | ------------------ | -------------------------------------------------------- |
| Index     | Whole package      | Editorial title, product-diagram callouts pinned to it   |
| Work      | Warp scheduler     | Role list · detail card · timeline Gantt of every role   |
| Projects  | HBM3e stacks       | Featured project · category filters · filmstrip of all 12 |
| Skills    | GPC array          | Cluster tags pinned to each GPC · the active cluster's tools |
| Education | L2 cache           | Counters · one card per school, grad courses marked      |
| Life      | Register file      | Off-the-clock copy · four favourites                     |
| Contact   | Host interface     | One big call to action; pulses race to the edge fingers  |

Get anywhere from anywhere:

- **Scroll / swipe** — a trackpad scrubs the flight with your fingers and
  snaps on release; a mouse notch or a swipe flies one room.
- **Dock**, **↑ ↓**, **1–7**, **Home / End**.
- **⌘K** (or **/**) — a command palette over every room, project, role, skill
  and contact action.
- **Click any block on the die** — it flies to that room and selects the item
  the block holds. Inside a room, pointing at a block selects it.
- **Deep links** — `#work`, `#projects`, … open straight into a room.

## How it's put together

- [`src/lib/data.ts`](src/lib/data.ts) — all content.
- [`src/lib/chip.ts`](src/lib/chip.ts) — the floorplan. Geometry, textures,
  heat overlays, DOM anchors and camera targets all derive from it.
- [`src/lib/views.ts`](src/lib/views.ts) — the rooms and their orbital camera
  poses (target, distance, azimuth, elevation, plus a projection view offset
  that slides the subject clear of the layout). Separate poses for phones.
- [`src/lib/nav.ts`](src/lib/nav.ts) — navigation state (`from`, `to`, `t`)
  kept outside React; input handling, snapping, inertia lockout, hash sync.
- [`src/components/scene/`](src/components/scene) — the render:
  - `textures.ts` draws every surface procedurally on canvases (no image
    assets). The die is drawn twice from the same code — once as the surface,
    once as a white-on-black glow mask the heat overlays sample.
  - `Heat.tsx` — the thermal layer and 3D picking.
  - `Pulses.tsx` — signal pulses down the PCB traces, animated entirely in a
    shader along each ribbon's arc length.
  - `CameraRig.tsx` — orbit-space interpolation with a lift on long hops,
    a damped chase, pointer parallax, and anchor projection for the DOM.
  - Lighting is a procedural studio environment (drei `Lightformer`s); the
    die's iridescence uses a thin-film thickness map so it shimmers through
    colours instead of one tint.
- [`src/components/ui/`](src/components/ui) — chrome, palette, loader and one
  file per room under `views/`.
- [`src/app/page.tsx`](src/app/page.tsx) server-renders a plain-HTML mirror of
  every fact for crawlers and screen readers.

Software rasterisers (no GPU) are detected and get a lighter pipeline;
`?quality=low|high` forces either. If WebGL is unavailable or lost, the UI
keeps working over a flat backdrop. `prefers-reduced-motion` drops parallax
and flight time.

## Stack

Next.js 16 (static export) · React 19 · Tailwind CSS v4 · react-three-fiber /
three.js / drei · @react-three/postprocessing · zustand · motion.
Type: Instrument Serif, Geist, Geist Mono.

## Running

```bash
npm run dev
```

```bash
npm run build   # static export to out/, deployed to GitHub Pages
```
