/**
 * The rooms of the site. Each one is a camera pose over its own part of the
 * card plus a full-screen composition laid out around what the pose frames.
 *
 * A pose is orbital (a target, a distance and two angles) so a flight between
 * rooms swings across the board instead of cutting through it. `follow` is
 * how far the camera leans toward whatever is selected inside the room.
 */

export type ViewId = "index" | "work" | "projects" | "skills" | "education" | "life" | "contact";

export type Pose = {
  target: [number, number, number];
  dist: number;
  /** Degrees around +y, 0 = looking from +z (the board's front edge). */
  az: number;
  /** Degrees above the board. */
  el: number;
  fov: number;
  /** Projection view offset as a fraction of the viewport (slides the subject). */
  fx: number;
  fy: number;
};

export type View = {
  id: ViewId;
  label: string;
  /** The label where there is only room for a word: the dock on a phone. */
  short?: string;
  /** What the room is on the board. */
  part: string;
  /** Silkscreen designator of that part. */
  ref: string;
  wide: Pose;
  narrow: Pose;
  /** What a phone changes about the narrow pose, to frame the part between the title and the sheet. */
  phone?: Partial<Pose>;
  /** 0..1: how far the target moves toward the selected part. */
  follow: number;
  /** How much of the usual drift (pointer and breath) turns the view sideways. 1 if left out. */
  sway?: number;
  /** The same on a phone, where the shot is tighter and follows harder. */
  nfollow?: number;
  /** And on a phone alone, if it differs from other narrow windows. */
  pfollow?: number;
  /**
   * Degrees the view tips per unit the selected part sits off the room's
   * centre, away from that side: a part on the left tips it right, one at
   * the back tips it forward. The centre rests flat.
   */
  tilt?: number;
  /**
   * The widest-screen aspect the wide pose was framed for. The field of view
   * is vertical, so a squarer window loses width at the sides: below this
   * aspect the camera backs off in step to keep the same width in shot.
   */
  fit?: number;
};

export const VIEWS: View[] = [
  {
    id: "index",
    label: "Index",
    part: "SV-PG26 board",
    ref: "PCB",
    wide: { target: [-2, 0, -3], dist: 230, az: 24, el: 49, fov: 28, fx: -0.165, fy: 0.01 },
    narrow: { target: [-2, 0, -3], dist: 230, az: 14, el: 62, fov: 34, fx: 0, fy: 0.18 },
    phone: { dist: 250, fy: 0.27 },
    follow: 0,
    fit: 1.95,
  },
  {
    id: "work",
    label: "Experience",
    short: "Work",
    part: "Power stage",
    ref: "L1–L7",
    wide: { target: [-6, 1.2, -24], dist: 76, az: 0, el: 38, fov: 30, fx: 0, fy: 0.19 },
    narrow: { target: [-6, 1.2, -24], dist: 82, az: 0, el: 44, fov: 36, fx: 0, fy: 0.18 },
    phone: { dist: 90, fy: 0.225 },
    follow: 0.12,
    // A straight row across the window: any turn shows as a slope.
    sway: 0.2,
    nfollow: 0.85,
  },
  {
    id: "projects",
    label: "Projects",
    part: "Memory array",
    ref: "U2–U16",
    wide: { target: [38.5, 0.9, -3.6], dist: 80, az: -10, el: 58, fov: 32, fx: -0.22, fy: 0.04 },
    narrow: { target: [38.5, 0.9, -3.6], dist: 100, az: -4, el: 64, fov: 38, fx: 0, fy: 0.2 },
    phone: { fy: 0.21 },
    follow: 0.14,
    nfollow: 0.55,
    tilt: 0.36,
  },
  {
    id: "skills",
    label: "Skills",
    part: "GPC array",
    ref: "U1",
    wide: { target: [0.9, 1.1, 0], dist: 25.5, az: 8, el: 62, fov: 34, fx: -0.21, fy: 0.055 },
    narrow: { target: [0.9, 1.1, 0], dist: 36, az: 0, el: 70, fov: 38, fx: 0, fy: 0.2 },
    // Turned on its side: the clusters then lie wide enough to carry their names.
    phone: { dist: 50, az: -90, el: 74, fy: 0.235 },
    // Barely leans: all six clusters have to stay in shot whichever is picked.
    follow: 0.08,
    nfollow: 0.3,
    pfollow: 0,
  },
  {
    id: "education",
    label: "Education",
    short: "School",
    part: "Boot ROMs",
    ref: "U20–U21",
    wide: { target: [-35, 0.9, -1], dist: 50, az: -14, el: 54, fov: 32, fx: -0.115, fy: 0.03 },
    narrow: { target: [-35, 0.9, -1], dist: 66, az: -12, el: 56, fov: 36, fx: 0, fy: 0.115 },
    phone: { dist: 78, fy: 0.2 },
    follow: 0.12,
    nfollow: 0.3,
    pfollow: 0.85,
    fit: 1.95,
  },
  {
    id: "life",
    label: "Life",
    part: "Display outputs",
    ref: "J1–J4",
    // Square on to the bracket, so the ports and the cards over them sit level.
    wide: { target: [-64, 1.3, -6], dist: 50, az: -90, el: 18, fov: 30, fx: 0, fy: -0.15 },
    narrow: { target: [-64, 1.4, -6], dist: 92, az: -90, el: 24, fov: 36, fx: 0, fy: 0.18 },
    phone: { dist: 108, fy: 0.16 },
    follow: 0.15,
    pfollow: 0,
    fit: 1.72,
  },
  {
    id: "contact",
    label: "Contact",
    part: "PCIe x16 edge",
    ref: "P1",
    wide: { target: [-8, 0.3, 30], dist: 44, az: 0, el: 34, fov: 32, fx: 0, fy: -0.23 },
    narrow: { target: [-8, 0.3, 30], dist: 74, az: 0, el: 30, fov: 36, fx: 0, fy: -0.06 },
    phone: { fy: -0.25 },
    follow: 0,
    fit: 1.6,
  },
];

export const VIEW_INDEX: Record<ViewId, number> = Object.fromEntries(VIEWS.map((v, i) => [v.id, i])) as Record<
  ViewId,
  number
>;

/** Where the camera starts, before the first room is reached: far and high. */
export const INTRO_POSE: Pose = { target: [0, 0, 0], dist: 320, az: 70, el: 72, fov: 28, fx: 0, fy: 0 };
