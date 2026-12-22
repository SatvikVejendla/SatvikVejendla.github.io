"use client";

import { create } from "zustand";

type State = {
  /** Room the camera is nearest to — what the dock highlights. */
  view: number;
  /** The two rooms currently mounted: the one being left and the one arriving. */
  from: number;
  to: number;

  /** 3D scene has drawn a frame. */
  ready: boolean;
  /** Loader has gone. */
  booted: boolean;
  /** WebGL failed or was lost; the UI runs over a flat backdrop. */
  fault: boolean;

  /* Per-room selections. Hovering the die or the UI writes these, and the
   * heat over the die reads them, so the two always point at the same thing. */
  job: number;
  project: number;
  filter: string;
  skill: number;
  school: number | null;
  fav: number | null;
  /** The contact link picked out on the edge connector; null lights all of it. */
  lane: number | null;

  /** Block id the pointer is over in 3D or in a callout. */
  hover: string | null;

  palette: boolean;
  toast: { id: number; text: string } | null;

  set: (p: Partial<State>) => void;
  notify: (text: string) => void;
};

export const useApp = create<State>((set) => ({
  view: 0,
  from: 0,
  to: 0,
  ready: false,
  booted: false,
  fault: false,
  job: 0,
  project: 1,
  filter: "ALL",
  skill: 0,
  school: 0,
  fav: 0,
  lane: 0,
  hover: null,
  palette: false,
  toast: null,
  set: (p) => set(p),
  notify: (text) => set({ toast: { id: Date.now(), text } }),
}));
