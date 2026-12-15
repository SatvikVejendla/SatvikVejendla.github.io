/**
 * Screen positions of the world anchors in chip.ts, written by the scene once
 * per frame and read by DOM overlays that pin labels to parts. Plain mutable
 * data: nothing here goes through React.
 */
export const screen: Record<string, { x: number; y: number; on: boolean }> = {};

/** Camera readout for the HUD and for anything that follows the shot. */
export const cam = { az: 0, el: 0, dist: 0, tx: 0, tz: 0 };
