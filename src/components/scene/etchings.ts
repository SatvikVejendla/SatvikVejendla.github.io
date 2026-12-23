/**
 * One line drawing per project, etched into the face of its memory chip. Each
 * is drawn in the chip's own 512 x 416 cell; `box` is the room it takes up
 * there, by which it is centred in the space the name leaves. The ones marked
 * `beside` stay exactly where they are drawn, next to a name that leaves room
 * at its side. `ink(a)` is the pen at strength `a`: silkscreen
 * on the chip itself, white on the glow mask that lights when it's picked.
 */

type Ctx = CanvasRenderingContext2D;
type Ink = (a: number) => string;
type Etching = (c: Ctx, ink: Ink) => void;

const PEN = 6;

function line(c: Ctx, pts: readonly (readonly [number, number])[], close = false) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
  c.stroke();
}
function dot(c: Ctx, x: number, y: number, r: number, fill = true) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) c.fill();
  else c.stroke();
}
function box(c: Ctx, x: number, y: number, w: number, h: number, r: number, fill = false) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) c.fill();
  else c.stroke();
}

/** A command prompt, waiting. */
const prompt: Etching = (c, ink) => {
  c.strokeStyle = c.fillStyle = ink(1);
  c.lineWidth = 26;
  line(c, [[210, 150], [292, 222], [210, 294]]);
  c.fillRect(322, 276, 122, 26);
};

/** Attention: a row of tokens, each looking back at the ones before it. */
const attention: Etching = (c, ink) => {
  const x = (i: number) => 96 + i * 54;
  const y = 306;
  for (let i = 1; i < 8; i++)
    for (let j = 0; j < i; j++) {
      const strong = (i * 5 + j * 3) % 7 < 2;
      c.strokeStyle = ink(strong ? 1 : 0.3);
      c.lineWidth = strong ? PEN : 3;
      const r = (x(i) - x(j)) / 2;
      c.beginPath();
      c.ellipse(x(j) + r, y, r, Math.min(r * 0.95, 172), 0, Math.PI, 0);
      c.stroke();
    }
  c.fillStyle = ink(1);
  for (let i = 0; i < 8; i++) dot(c, x(i), y, 11);
};

/** The training loop: act, get scored, go again. */
const loop: Etching = (c, ink) => {
  const x = 372;
  const y = 232;
  const r = 98;
  c.strokeStyle = c.fillStyle = ink(1);
  c.lineWidth = 13;
  for (const a of [0.35, 0.35 + Math.PI]) {
    c.beginPath();
    c.arc(x, y, r, a, a + 2.35);
    c.stroke();
    const e = a + 2.35;
    const px = x + Math.cos(e) * r;
    const py = y + Math.sin(e) * r;
    c.save();
    c.translate(px, py);
    c.rotate(e + Math.PI / 2);
    c.beginPath();
    c.moveTo(-4, -27);
    c.lineTo(38, 0);
    c.lineTo(-4, 27);
    c.closePath();
    c.fill();
    c.restore();
  }
  c.lineWidth = PEN;
  box(c, x - 34, y - 34, 68, 68, 6);
  for (const k of [-18, 0, 18]) {
    line(c, [[x + k, y - 34], [x + k, y - 50]]);
    line(c, [[x + k, y + 34], [x + k, y + 50]]);
  }
};

/** A robot dog, mid-stride. */
const quadruped: Etching = (c, ink) => {
  c.strokeStyle = c.fillStyle = ink(1);
  c.lineWidth = 14;
  box(c, 196, 186, 196, 50, 16);
  // Head and neck.
  line(c, [[392, 200], [420, 176]]);
  box(c, 412, 146, 66, 40, 10);
  dot(c, 458, 166, 6);
  // Legs: the near pair, then the far pair fainter behind.
  const leg = (hip: number, knee: [number, number], foot: [number, number], a: number) => {
    c.strokeStyle = c.fillStyle = ink(a);
    line(c, [[hip, 236], knee, foot]);
    dot(c, hip, 236, 11);
    dot(c, ...foot, 9);
  };
  leg(250, [286, 284], [262, 332], 0.45);
  leg(346, [318, 282], [300, 330], 0.45);
  leg(222, [196, 284], [226, 334], 1);
  leg(372, [404, 280], [388, 334], 1);
};

/** A table, with the rows a query pulled out of it. */
const table: Etching = (c, ink) => {
  const x0 = 214;
  const y0 = 130;
  const cw = 64;
  const rh = 36;
  c.fillStyle = ink(0.75);
  c.fillRect(x0, y0, cw * 4, rh);
  c.fillStyle = ink(0.4);
  for (const r of [2, 4]) c.fillRect(x0, y0 + r * rh, cw * 4, rh);
  c.strokeStyle = ink(0.8);
  c.lineWidth = 4;
  for (let k = 0; k <= 6; k++) line(c, [[x0, y0 + k * rh], [x0 + cw * 4, y0 + k * rh]]);
  for (let k = 0; k <= 4; k++) line(c, [[x0 + k * cw, y0], [x0 + k * cw, y0 + 6 * rh]]);
};

/** Two text messages, one still being typed. */
const chat: Etching = (c, ink) => {
  c.fillStyle = ink(0.45);
  c.beginPath();
  c.roundRect(150, 142, 214, 80, [36, 36, 36, 6]);
  c.fill();
  c.strokeStyle = c.fillStyle = ink(1);
  c.lineWidth = 9;
  c.beginPath();
  c.roundRect(274, 242, 200, 84, [38, 38, 6, 38]);
  c.stroke();
  for (const k of [-46, 0, 46]) dot(c, 374 + k, 284, 13);
};

/** A sweep's heat map, homing in on the fastest setting. */
const sweep: Etching = (c, ink) => {
  const s = 38;
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 10; x++) {
      const d = Math.hypot((x - 6) * 0.8, y - 1.5);
      c.fillStyle = ink(Math.max(0.12, 0.95 * Math.exp(-((d / 1.9) ** 2))));
      c.fillRect(66 + x * s, 150 + y * s, s - 6, s - 6);
    }
  const cx = 66 + 6 * s + 16;
  const cy = 150 + 2 * s - 3;
  c.strokeStyle = ink(1);
  c.lineWidth = PEN;
  dot(c, cx, cy, 44, false);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) line(c, [[cx + dx * 32, cy + dy * 32], [cx + dx * 60, cy + dy * 60]]);
};

/** A drive gear, and the path it follows. */
const gear: Etching = (c, ink) => {
  const x = 388;
  const y = 226;
  c.strokeStyle = c.fillStyle = ink(1);
  c.lineWidth = 9;
  c.beginPath();
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const at = (r: number, o: number) => [x + Math.cos(a + o) * r, y + Math.sin(a + o) * r] as const;
    const p = [at(74, -0.17), at(98, -0.1), at(98, 0.1), at(74, 0.17)];
    p.forEach(([px, py], k) => (i + k ? c.lineTo(px, py) : c.moveTo(px, py)));
  }
  c.closePath();
  c.stroke();
  dot(c, x, y, 26, false);
  c.setLineDash([16, 14]);
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(66, 330);
  c.bezierCurveTo(150, 190, 190, 350, 278, 262);
  c.stroke();
  c.setLineDash([]);
  dot(c, 66, 330, 12);
};

/** An open journal. */
const journal: Etching = (c, ink) => {
  const x = 336;
  c.strokeStyle = ink(1);
  c.lineWidth = 9;
  for (const k of [-1, 1]) {
    c.beginPath();
    c.moveTo(x, 156);
    c.bezierCurveTo(x + k * 40, 128, x + k * 96, 126, x + k * 140, 142);
    c.lineTo(x + k * 140, 308);
    c.bezierCurveTo(x + k * 96, 292, x + k * 40, 294, x, 322);
    c.stroke();
    c.save();
    c.strokeStyle = ink(0.55);
    c.lineWidth = PEN;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(x + k * 28, 192 + i * 34);
      c.quadraticCurveTo(x + k * 70, 172 + i * 34, x + k * (i === 2 ? 84 : 112), 174 + i * 34);
      c.stroke();
    }
    c.restore();
  }
  line(c, [[x, 156], [x, 322]]);
};

/** A kanban board, with a card on the move. */
const kanban: Etching = (c, ink) => {
  const cols = [3, 2, 1];
  cols.forEach((n, i) => {
    const x = 196 + i * 98;
    c.strokeStyle = ink(0.6);
    c.lineWidth = PEN;
    box(c, x, 122, 84, 206, 8);
    c.fillStyle = ink(i === 1 ? 0.75 : 0.45);
    for (let k = 0; k < n; k++) box(c, x + 13, 138 + k * 58, 58, 44, 5, true);
  });
  c.strokeStyle = ink(1);
  c.lineWidth = 10;
  line(c, [[408, 262], [426, 282], [462, 236]]);
};

/** A heart with its beat running through it. */
const heart: Etching = (c, ink) => {
  const x = 366;
  const y = 176;
  c.strokeStyle = ink(0.8);
  c.lineWidth = 10;
  c.beginPath();
  c.moveTo(x, 330);
  c.bezierCurveTo(x - 150, 236, x - 118, 122, x - 54, 122);
  c.bezierCurveTo(x - 24, 122, x - 6, 140, x, y - 14);
  c.bezierCurveTo(x + 6, 140, x + 24, 122, x + 54, 122);
  c.bezierCurveTo(x + 118, 122, x + 150, 236, x, 330);
  c.closePath();
  c.stroke();
  c.strokeStyle = ink(1);
  c.lineWidth = 9;
  line(c, [[206, 226], [310, 226], [332, 180], [362, 282], [388, 202], [402, 226], [526, 226]]);
};

/** A network that grew its own shape: uneven layers, links that skip ahead. */
const network: Etching = (c, ink) => {
  const N: [number, number][] = [[150, 190], [150, 262], [150, 334], [248, 158], [262, 290], [342, 222], [380, 320], [462, 178], [462, 278]];
  const E: [number, number, boolean][] = [
    [0, 3, true], [0, 4, false], [1, 3, false], [1, 4, true], [2, 4, true], [2, 6, false],
    [3, 5, true], [4, 5, true], [4, 6, false], [3, 7, false], [5, 7, true], [5, 8, false], [6, 8, true],
  ];
  for (const [a, b, strong] of E) {
    c.strokeStyle = ink(strong ? 1 : 0.4);
    c.lineWidth = strong ? 7 : 4;
    line(c, [N[a], N[b]]);
  }
  c.fillStyle = ink(1);
  for (const [x, y] of N) dot(c, x, y, 17);
};

/** Results so far, and the range they're heading for. */
const forecast: Etching = (c, ink) => {
  c.strokeStyle = ink(0.55);
  c.lineWidth = PEN;
  line(c, [[96, 130], [96, 320], [440, 320]]);
  c.fillStyle = ink(0.3);
  c.beginPath();
  c.moveTo(236, 228);
  c.quadraticCurveTo(330, 150, 436, 126);
  c.lineTo(436, 214);
  c.quadraticCurveTo(330, 214, 236, 228);
  c.fill();
  c.strokeStyle = c.fillStyle = ink(1);
  c.lineWidth = 11;
  c.beginPath();
  c.moveTo(112, 302);
  c.quadraticCurveTo(168, 288, 236, 228);
  c.stroke();
  c.lineWidth = 9;
  c.setLineDash([16, 16]);
  c.beginPath();
  c.moveTo(236, 228);
  c.quadraticCurveTo(320, 176, 436, 166);
  c.stroke();
  c.setLineDash([]);
  dot(c, 236, 228, 15);
};

/** A decision tree, growing from a medical cross. */
const tree: Etching = (c, ink) => {
  const mid: [number, number][] = [[176, 236], [336, 236]];
  const leaves: [number, number][] = [[126, 318], [226, 318], [286, 318], [386, 318]];
  c.lineWidth = 8;
  c.strokeStyle = ink(0.6);
  mid.forEach((m, i) => {
    line(c, [[256, 176], m]);
    for (const l of leaves.slice(i * 2, i * 2 + 2)) line(c, [m, l]);
  });
  c.fillStyle = ink(1);
  c.fillRect(241, 108, 30, 86);
  c.fillRect(213, 136, 86, 30);
  for (const [x, y] of mid) dot(c, x, y, 17);
  leaves.forEach(([x, y], i) => {
    c.fillStyle = ink(i === 2 ? 1 : 0.55);
    box(c, x - 20, y - 16, 40, 32, 6, true);
  });
};

/** A stopwatch whose dial is a run's seven splits, one of them slow. */
const splits: Etching = (c, ink) => {
  const x = 402;
  const y = 246;
  const cuts = [0, 0.1, 0.26, 0.42, 0.58, 0.68, 0.8, 1];
  c.save();
  c.lineCap = "butt";
  for (let i = 0; i < 7; i++) {
    const at = (k: number) => -Math.PI / 2 + k * Math.PI * 2;
    c.strokeStyle = ink(i === 2 ? 1 : 0.5);
    c.lineWidth = i === 2 ? 30 : 18;
    c.beginPath();
    c.arc(x, y, 76, at(cuts[i]) + 0.05, at(cuts[i + 1]) - 0.05);
    c.stroke();
  }
  c.restore();
  c.strokeStyle = c.fillStyle = ink(1);
  c.lineWidth = 11;
  line(c, [[x, y], [x + 36, y + 32]]);
  dot(c, x, y, 11);
  c.fillRect(x - 9, y - 108, 18, 20);
  c.fillRect(x - 26, y - 121, 52, 16);
};

export type Placed = { draw: Etching; box: [x0: number, y0: number, x1: number, y1: number]; beside?: true };

/** By project id. */
export const ETCHINGS: Record<string, Placed> = {
  evals: { draw: forecast, box: [93, 123, 442, 323] },
  pyhealth: { draw: tree, box: [106, 108, 406, 334] },
  mcsr: { draw: splits, box: [311, 125, 493, 337], beside: true },
  xec: { draw: prompt, box: [197, 137, 444, 307] },
  "cuda-gpt": { draw: attention, box: [85, 131, 485, 317], beside: true },
  "rl-agents": { draw: loop, box: [250, 110, 494, 354] },
  snn: { draw: quadruped, box: [184, 140, 484, 346] },
  sqlengine: { draw: table, box: [212, 128, 472, 348], beside: true },
  melm: { draw: chat, box: [150, 138, 478, 330] },
  kernelsearch: { draw: sweep, box: [66, 150, 440, 296] },
  vex: { draw: gear, box: [54, 128, 486, 342], beside: true },
  reflev: { draw: journal, box: [191, 127, 481, 326] },
  kanzure: { draw: kanban, box: [193, 119, 479, 331] },
  mentalth: { draw: heart, box: [202, 117, 530, 335] },
  neatjs: { draw: network, box: [133, 141, 479, 351] },
};
