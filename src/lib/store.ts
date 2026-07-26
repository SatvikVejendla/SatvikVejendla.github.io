"use client";

import { create } from "zustand";
import { STOPS } from "./journey";
import type { RegionId } from "./regions";

type State = {
  /** Index of the stop the journey is currently parked on (or nearest to). */
  index: number;
  region: RegionId;
  focus: number;
  /** Boot overlay dismissed. */
  booted: boolean;
  /** 3D scene has drawn its first frame. */
  ready: boolean;
  /** Index into PROJECTS of the bank opened for full detail, if any. */
  openProject: number | null;

  setIndex: (index: number) => void;
  openProjectAt: (i: number) => void;
  closeProject: () => void;
  boot: () => void;
  setReady: () => void;
};

export const useApp = create<State>((set, get) => ({
  index: 0,
  region: STOPS[0].region,
  focus: STOPS[0].focus,
  booted: false,
  ready: false,
  openProject: null,

  // Called only when the *rounded* stop changes, so the React tree re-renders
  // once per arrival rather than once per scroll event.
  setIndex: (index) => {
    if (get().index === index) return;
    const stop = STOPS[index];
    set({ index, region: stop.region, focus: stop.focus });
  },

  openProjectAt: (openProject) => set({ openProject }),
  closeProject: () => set({ openProject: null }),

  boot: () => set({ booted: true }),
  setReady: () => set({ ready: true }),
}));
