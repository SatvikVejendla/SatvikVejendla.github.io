/**
 * One look at the GPU, shared. Opening a WebGL context costs a few hundred
 * milliseconds on a cold start, so everything that needs to know asks here.
 */

export type Tier = "none" | "low" | "high";

let tier: Tier | undefined;

/**
 * Software rasterisers (no GPU, remote desktops, some VMs) get a lighter
 * pipeline rather than a slideshow. `?quality=low|high` forces either.
 */
export function gpuTier(): Tier {
  if (tier) return tier;
  tier = "none";
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (gl) {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const name = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
      tier = /swiftshader|basic render|llvmpipe|software|softpipe/i.test(name) ? "low" : "high";
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    }
  } catch {}
  const forced = new URLSearchParams(location.search).get("quality");
  if (tier !== "none" && (forced === "low" || forced === "high")) tier = forced;
  return tier;
}
