# Satvik Vejendla — Portfolio

A portfolio you fly over. The whole site is one graphics card rendered in
three.js: an iridescent GPU die and HBM in the middle, a power stage, a memory
array, boot ROMs, display outputs and gold edge fingers spread across the
board. Every part of the résumé is a physical part of that card (each role's
name is marked on a power-stage choke, each project's on a memory chip) and
the part you're reading **heats up**: its markings glow ember to white-hot and
the heat bleeds into the board around it.

## Rooms, not a scroll

There is no long page. The site is seven full-screen rooms, each a camera pose
over its own part of the card, so moving between rooms is a flight across the
board, and the camera leans toward whatever you select inside a room:

| Room      | On the card                     | Composition                                          |
| --------- | ------------------------------- | ---------------------------------------------------- |
| Index     | The whole board                 | Title, callouts pinned to each room's part           |
| Work      | Power stage, one phase per role | Tags over each choke · timeline · detail panel       |
| Projects  | Memory array, one chip per project | Filters · pager · featured project               |
| Skills    | GPC array on the die            | Cluster tags pinned to each GPC · its tools          |
| Education | Two boot ROMs, one per school   | Counters · one card per school                       |
| Life      | Display outputs                 | Copy · a favourite pinned over each port             |
| Contact   | PCIe edge fingers               | One call to action; pulses race to the fingers       |

Get anywhere from anywhere:

- **Scroll / swipe**: one gesture is one room. A trackpad's inertia tail is
  swallowed; a fresh push inside it counts as a new gesture.
- **Swipe sideways** (touch): the next role, project, cluster, school or
  favourite in the open room.
- **Dock**, **↑ ↓**, **1–7**, **Home / End**.
- **⌘K** (or **/**) — a command palette over every room, project, role, skill
  and contact action.
- **Click any part on the board**: it flies to that room and selects the item
  the part holds. Inside a room, pointing at a part selects it.
- **Deep links** — `#work`, `#projects`, … open straight into a room.

## How it's put together

- [`src/lib/data.ts`](src/lib/data.ts) — all content.
- [`src/lib/chip.ts`](src/lib/chip.ts) — the board layout and die floorplan.
  Geometry, textures, heat overlays, DOM anchors and camera targets all derive
  from it.
- [`src/lib/views.ts`](src/lib/views.ts) — the rooms and their orbital camera
  poses (target, distance, azimuth, elevation, plus a projection view offset
  that slides the subject clear of the layout). Separate poses for phones.
- [`src/lib/nav.ts`](src/lib/nav.ts) — navigation state (`from`, `to`, `t`)
  kept outside React; timed flights, gesture detection, hash sync.
- [`src/components/scene/`](src/components/scene) — the render:
  - `textures.ts` draws every surface procedurally on canvases (no image
    assets), including the markings on every part in the page's own fonts.
    Each marked surface is drawn twice from the same code: once as the
    surface, once as a white-on-black glow mask the heat overlays sample.
  - `Heat.tsx` — the thermal layer and 3D picking.
  - `etchings.ts` — the line drawing on each project's memory chip, by project id.
  - `Power.tsx` — the power-on: parts pop up through the board in the order set by
    `src/lib/power.ts`. Plays only when a visit opens on the home page.
  - `Pulses.tsx` — signal pulses down the PCB traces, animated entirely in a
    shader along each ribbon's arc length. Each trace belongs to a part, so
    the selected part's lanes run brightest.
  - `CameraRig.tsx` — flights take off from wherever the camera is and climb
    in proportion to the distance flown; pointer parallax; fog and the shadow
    frustum follow the shot; anchor projection for the DOM.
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
Type: Archivo (expanded, for headlines and part markings), IBM Plex Sans, IBM Plex Mono.

## Running

```bash
npm run dev
```

```bash
npm run build   # static export to out/, deployed to GitHub Pages
```
