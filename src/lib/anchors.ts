/**
 * Screen positions of the world anchors in chip.ts, written by the scene once
 * per frame and read by DOM overlays that pin labels to parts. Plain mutable
 * data: nothing here goes through React.
 */
export type Pin = {
  x: number;
  y: number;
  on: boolean;
  /**
   * How the part sits on screen, for labels that line up with it: the rise of
   * its level edges per pixel across, and the drift per pixel down of its
   * other edges (upright on a port, front to back on a part lying flat).
   */
  rise: number;
  lean: number;
};

export const screen: Record<string, Pin> = {};

/** Camera readout for the HUD and for anything that follows the shot. */
export const cam = { az: 0, el: 0, dist: 0, tx: 0, tz: 0 };
