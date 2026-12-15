/**
 * The rooms of the site. Each one is a camera pose over the package plus a
 * full-screen composition laid out around whatever the pose frames.
 *
 * A pose is orbital — a target, a distance and two angles — so the flight
 * between two rooms swings around the package instead of cutting through it.
 */

export type ViewId =
  | "index"
  | "work"
  | "projects"
  | "skills"
  | "education"
  | "life"
  | "contact";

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
  /** What the room is called on the die. */
  part: string;
  wide: Pose;
  narrow: Pose;
};

export const VIEWS: View[] = [
  {
    id: "index",
    label: "Index",
    part: "AD-SV26 package",
    wide: { target: [0.6, 0.6, 0.4], dist: 60, az: 28, el: 38, fov: 30, fx: -0.2, fy: -0.03 },
    narrow: { target: [0, 0.6, 0], dist: 52, az: 24, el: 44, fov: 34, fx: 0, fy: 0.2 },
  },
  {
    id: "work",
    label: "Work",
    part: "Warp scheduler",
    wide: { target: [-5.2, 1.1, 0], dist: 25, az: -30, el: 52, fov: 34, fx: 0.03, fy: 0.03 },
    narrow: { target: [-5.7, 1.1, 0], dist: 21, az: -30, el: 52, fov: 38, fx: 0, fy: 0.24 },
  },
  {
    id: "projects",
    label: "Projects",
    part: "HBM3e stacks",
    wide: { target: [9, 1.4, 0.4], dist: 27, az: 24, el: 56, fov: 34, fx: -0.22, fy: 0.1 },
    narrow: { target: [9.4, 1.4, 0], dist: 34, az: 12, el: 62, fov: 38, fx: 0, fy: 0.27 },
  },
  {
    id: "skills",
    label: "Skills",
    part: "GPC array",
    wide: { target: [0.5, 1.1, 0], dist: 24, az: 6, el: 66, fov: 36, fx: -0.2, fy: 0.02 },
    narrow: { target: [0.5, 1.1, 0], dist: 23, az: 0, el: 72, fov: 40, fx: 0, fy: 0.25 },
  },
  {
    id: "education",
    label: "Education",
    part: "L2 cache",
    wide: { target: [0.5, 1.1, 0], dist: 17, az: -12, el: 34, fov: 34, fx: 0, fy: 0.14 },
    narrow: { target: [0.5, 1.1, 0], dist: 18, az: -10, el: 40, fov: 40, fx: 0, fy: 0.27 },
  },
  {
    id: "life",
    label: "Life",
    part: "Register file",
    wide: { target: [5.7, 1.1, 3.2], dist: 16, az: 52, el: 44, fov: 34, fx: -0.18, fy: 0.06 },
    narrow: { target: [5.7, 1.1, 3.2], dist: 15, az: 40, el: 48, fov: 40, fx: 0, fy: 0.25 },
  },
  {
    id: "contact",
    label: "Contact",
    part: "Host interface",
    wide: { target: [0, 0.4, 14], dist: 38, az: 0, el: 34, fov: 36, fx: 0, fy: 0.08 },
    narrow: { target: [0, 0.4, 14], dist: 40, az: 0, el: 22, fov: 42, fx: 0, fy: 0.12 },
  },
];

export const VIEW_INDEX: Record<ViewId, number> = Object.fromEntries(
  VIEWS.map((v, i) => [v.id, i]),
) as Record<ViewId, number>;

/** Where the camera starts, before the first room is reached: far and high. */
export const INTRO_POSE: Pose = {
  target: [0, 0, 0],
  dist: 120,
  az: 70,
  el: 70,
  fov: 30,
  fx: 0,
  fy: 0,
};
