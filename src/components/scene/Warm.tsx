import { useThree } from "@react-three/fiber";
import { Effect, type EffectComposer, Pass } from "postprocessing";
import { type RefObject, useEffect, useRef } from "react";
import * as THREE from "three";
import { paint, type Textures } from "./textures";

/** Never hold the first frame longer than this, whatever the driver says. */
const LIMIT = 8000;

/** Every material the post chain owns, its effects' internal passes included. */
function postMaterials(composer: EffectComposer | null) {
  const out = new Set<THREE.Material>();
  const seen = new Set<unknown>();
  const visit = (v: unknown) => {
    if (seen.has(v)) return;
    seen.add(v);
    if (v instanceof THREE.Material) out.add(v);
    else if (Array.isArray(v)) v.forEach(visit);
    else if (v instanceof Effect) Object.values(v).forEach(visit);
    else if (v instanceof Pass && v.enabled) {
      visit(v.fullscreenMaterial);
      Object.values(v).forEach(visit);
    }
  };
  composer?.passes.forEach(visit);
  return out;
}

/**
 * The generator's prefilter shader is the slowest one here and has no public
 * way to be compiled early, so reach in for it. If three ever renames it, the
 * bake still works; it just waits for that shader when it gets there.
 */
type Generator = THREE.PMREMGenerator & {
  _setSize?(size: number): void;
  _allocateTargets?(): THREE.WebGLRenderTarget;
  _ggxMaterial?: THREE.Material | null;
  _cubemapMaterial?: THREE.Material | null;
};

async function warm(
  gl: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  tex: Textures,
  composer: EffectComposer | null,
) {
  const cube = scene.environment as THREE.CubeTexture | null;
  const pmrem = new THREE.PMREMGenerator(gl) as Generator;
  let baked: THREE.WebGLRenderTarget | null = null;

  // The scene is drawn into the composer's linear buffer, not the canvas, and
  // that is baked into the shaders: compile them against a buffer like it.
  const buffer = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  gl.setRenderTarget(buffer);

  const extra = new THREE.Scene();
  // Which attributes a mesh has is part of the shader too; these passes all
  // draw plain quads without normals.
  const quad = new THREE.PlaneGeometry(1, 1).deleteAttribute("normal");
  const add = (m?: THREE.Material | null) => m && extra.add(new THREE.Mesh(quad, m));
  if (cube) {
    pmrem.compileCubemapShader();
    pmrem._setSize?.((cube.image as { width: number }[])[0].width);
    baked = pmrem._allocateTargets?.() ?? null;
    add(pmrem._cubemapMaterial);
    add(pmrem._ggxMaterial);
    // Only the filtered map's layout matters to the shaders, so the scene can
    // compile against it while it is still empty.
    if (baked) {
      baked.texture.mapping = THREE.CubeUVReflectionMapping;
      scene.environment = baked.texture;
    }
  }
  postMaterials(composer).forEach(add);
  const ready = [gl.compileAsync(scene, camera), gl.compileAsync(extra, camera)];

  gl.setRenderTarget(null);

  let breath = performance.now();
  for (const t of Object.values(tex)) {
    paint(t);
    gl.initTexture(t);
    // Come up for air now and then, so the loader keeps moving.
    if (performance.now() - breath > 30) {
      await new Promise((r) => setTimeout(r));
      breath = performance.now();
    }
  }
  try {
    await Promise.all(ready);
    if (cube) scene.environment = pmrem.fromCubemap(cube, baked).texture;
  } catch (e) {
    // Leave three the real thing to filter for itself, not the empty stand-in.
    scene.environment = cube;
    throw e;
  }
  buffer.dispose();
  quad.dispose();
}

/**
 * Gets every shader and texture onto the GPU before the first frame.
 *
 * Left alone, three links each program the first time something is drawn with
 * it and blocks until the driver is done, one after another. Asking for all of
 * them up front lets the driver compile them side by side on its own threads
 * while this one draws and uploads the textures.
 */
export function Warm({
  tex,
  composer,
  onDone,
}: {
  tex: Textures;
  composer: RefObject<EffectComposer | null>;
  onDone: () => void;
}) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const begun = useRef(false);

  useEffect(() => {
    if (begun.current) return;
    begun.current = true;
    const timer = setTimeout(onDone, LIMIT);
    warm(gl, scene, camera, tex, composer.current)
      // Whatever went wrong, three can still do it all the slow way.
      .catch(() => Object.values(tex).forEach(paint))
      .finally(() => {
        clearTimeout(timer);
        onDone();
      });
  }, [gl, scene, camera, tex, composer, onDone]);

  return null;
}
