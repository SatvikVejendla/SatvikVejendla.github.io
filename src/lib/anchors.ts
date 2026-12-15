/**
 * Screen positions of the world anchors in chip.ts, written by the scene once
 * per frame and read by DOM overlays that pin labels to the die. Plain mutable
 * data: nothing here goes through React.
 */
export const screen: Record<string, { x: number; y: number; on: boolean }> = {};

/** Camera readout for the HUD: azimuth, elevation, distance. */
export const cam = { az: 0, el: 0, dist: 0 };
