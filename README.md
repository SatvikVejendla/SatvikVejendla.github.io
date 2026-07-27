# SILICON — Satvik Vejendla

A portfolio built as a **GPU die**. You don't scroll it; you fly over it.

The whole site is one continuous 3D space: a procedurally-generated GPU
floorplan where every part of the résumé is a functional block on the chip.
There is no linear order — the die map, the region rail, the 3D blocks
themselves, and the number keys all jump straight to any block.

## The floorplan

| Block            | Region     | Content                          |
| ---------------- | ---------- | -------------------------------- |
| `DEVICE`         | Overview   | Name, roles, headline counters   |
| `L2 CACHE`       | Education  | Degrees, coursework, counters    |
| `WARP SCHEDULER` | Experience | One issue lane per role          |
| `MEMORY ARRAY`   | Projects   | A 3-wide grid of memory dies     |
| `SM ARRAY`       | Skills     | Six clusters of CUDA cores       |
| `REGISTER FILE`  | Off-Clock  | Personal, pinned favourites      |
| `HOST INTERFACE` | Contact    | PCIe lanes out to the host       |

The blocks tile the die with a single narrow gutter between them, the way real
silicon is packed — the floorplan diagram at the top of
[`src/lib/regions.ts`](src/lib/regions.ts) is the authoritative layout. SM cores
are extruded to their occupancy, cache lines hold a fixed resident set, and L2
runs as a wide central band separating the compute blocks from the host
interface, as it does on a real part.

Because everything is adjacent, the routing is short: the network-on-chip is a
handful of stubs running through the gutters rather than long hauls across open
substrate.

## Scroll is the camera

There are no navigation buttons. The page has one long scroll track
(`src/lib/journey.ts`), and scroll position *is* the camera path:

- Each stop on the track — one per role, per SM cluster, one per *row* of
  projects — carries a camera pose. Scroll position indexes between them and the camera
  interpolates continuously, so the whole site is a single unbroken flight.
- The path **bows upward** in the middle of long hops, so a jump across the die
  arcs over it instead of ploughing through.
- A **projection view offset** per region (not an off-centre aim) slides the
  framed block clear of whatever the layout puts on screen. It works
  identically from any camera orientation and keeps blocks dead-level.
- Progress lives outside React; only the rounded stop index enters state, so
  scrolling doesn't re-render the tree.
- Content fades out mid-transition and back in on arrival, via a `--settle`
  custom property written by the scroll handler.

Clicking a block in 3D, or a segment of the top-bar track, scrolls the page —
it never teleports. The exception is Projects: clicking a plate opens the full
record for that bank, and the page is locked while it is open so the camera
cannot drift out from under it.

### Projects, specifically

Twelve banks are laid out three across and four deep, read from directly
overhead. Each plate carries its own name, bank and tagline, rendered flat onto
the die itself (drei `Html` in `transform` mode — one world unit maps to
`400 / distanceFactor` pixels, which is how the label is sized to the plate).
Scrolling advances a whole row at a time, so the section takes a third of the
scroll it did as a single row of twelve.

## Layout variety

Each section composes its own full-screen layout around the block the camera
has framed, rather than reusing one docked panel:

| Section    | Composition                                               |
| ---------- | --------------------------------------------------------- |
| Overview   | Centred title over the die as a horizon                   |
| Education  | Heading on top, coursework + cards along the base           |
| Experience | Free-standing column upper-left, issue queue across the base |
| Projects   | Straight overhead; each plate carries its own label         |
| Skills     | A 3x2 overlay sitting directly on the 3x2 cluster array    |
| Off-Clock  | Copy centred on top, four registers across the base        |
| Contact    | Centred and wide, PCIe fingers as backdrop                 |

On narrow screens every section collapses to a bottom sheet and the camera
lifts its subject above it instead of shifting sideways.

## Stillness

The die does not loop. There are no travelling packets, no pulsing cores, no
flickering cache lines, and the camera has no idle drift. Core heights, cache
occupancy and lane levels are all baked once; the only things that change are
the camera — which moves only because the page scrolled — and the brightness of
the block being read. Stop scrolling and the frame stops dead.

The one exception is the film grain in the post-processing chain, which
regenerates per frame by design. Drop `<Noise>` from
[`Scene.tsx`](src/components/scene/Scene.tsx) for a fully frozen image.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19**
- **Tailwind CSS v4**
- **react-three-fiber / three.js / drei** — all geometry is procedural; there
  are no external model or texture assets
- **@react-three/postprocessing** — bloom, chromatic aberration, vignette, grain
- **zustand** for navigation state, **motion** for panel transitions

## Notes

- All content lives in one place: [`src/lib/data.ts`](src/lib/data.ts).
- The floorplan geometry, camera poses and minimap all derive from
  [`src/lib/regions.ts`](src/lib/regions.ts), so the world can never drift out
  of sync with the map.
- [`src/app/page.tsx`](src/app/page.tsx) server-renders a complete, plain-HTML
  mirror of every fact on the site for crawlers and screen readers.
- WebGL context loss is caught and surfaced as a "DEVICE FAULT" reset prompt.
- The boot readout dismisses itself as soon as the canvas has painted; there is
  no click gate.

## Running

```bash
npm run dev
```

```bash
npm run build
```
