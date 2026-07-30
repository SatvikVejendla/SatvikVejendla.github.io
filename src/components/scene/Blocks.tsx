"use client";

import { Edges, Html } from "@react-three/drei";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { damp, hash } from "@/lib/anim";
import { scroll } from "@/lib/journey";
import {
  ACCENT,
  EXPERIENCE,
  FAVORITES,
  PROJECTS,
  SKILL_CLUSTERS,
} from "@/lib/data";
import {
  L2,
  LANE_X0,
  LANE_X1,
  PCIE,
  REG,
  MEM_CELL,
  GUTTER,
  SM_CELL,
  laneZ,
  memPos,
  memRowOf,
  smPos,
} from "@/lib/regions";
import { useApp } from "@/lib/store";
import { PACKAGE, useCursor } from "./parts";

/**
 * The die is deliberately still. Nothing loops on a timer — the only thing
 * that moves is the camera, and the one block it is currently reading.
 *
 * The blocks are scenery, not controls: clicking one does not navigate.
 * Navigation is the top-bar track and the scroll itself. The one exception is
 * a memory plate, which opens that project's record — that reveals detail
 * rather than moving you somewhere, and it advertises itself with a cursor.
 */

function stop(e: ThreeEvent<MouseEvent>) {
  e.stopPropagation();
}

/* ================================================================== *
 * HBM ARRAY — projects
 * A grid of memory dies read from directly overhead. Each plate carries
 * its own name and tagline; the row under the camera lifts and lights,
 * and clicking a plate opens the full record.
 * ================================================================== */

const PLATE_W = MEM_CELL.w - GUTTER;
const PLATE_D = MEM_CELL.d - GUTTER;
/**
 * drei maps one world unit to 400/distanceFactor pixels. The 420px label is
 * sized to 2.35 world units so it sits inside a plate of PLATE_W with margin,
 * and renders at ~180px per unit, which keeps the type crisp up close.
 */
const LABEL_UNITS = PLATE_W - 0.4;
const LABEL_PX = 420;
/** Rules flanking the plate's address line. */
const HAIRLINE = { flex: 1, height: 1, opacity: 0.5 } as const;
const LABEL_DISTANCE_FACTOR = (400 * LABEL_UNITS) / LABEL_PX;

function MemoryPlate({
  index,
  active,
  inSection,
  labelled,
  narrow,
}: {
  index: number;
  /** True when this plate's row is the one the camera is parked on. */
  active: boolean;
  /**
   * True while the journey is in the projects region. Gates the
   * interactivity: elsewhere on the die these plates are just scenery you
   * happen to fly over, so they must not react to the pointer.
   */
  inSection: boolean;
  /** True once the camera has settled enough for the label to sit true. */
  labelled: boolean;
  /**
   * Portrait viewports read the array from much further back, so the plate is
   * a third of its desktop width on screen. The eyebrow and tagline would
   * come out at five or six pixels — the name alone, set large, is all that
   * survives the distance.
   */
  narrow: boolean;
}) {
  const project = PROJECTS[index];
  const accent = ACCENT[project.accent];
  const pos = memPos(index);

  const group = useRef<THREE.Group>(null);
  const bodyMat = useRef<THREE.MeshStandardMaterial>(null);
  const faceMat = useRef<THREE.MeshBasicMaterial>(null);
  const hovered = useRef(false);
  const cursor = useCursor();

  useFrame((_, dt) => {
    const lift = active ? 0.26 : 0;
    const hot = active || hovered.current;
    if (group.current) {
      group.current.position.y = damp(group.current.position.y, lift, 6, dt);
    }
    if (bodyMat.current) {
      bodyMat.current.emissiveIntensity = damp(
        bodyMat.current.emissiveIntensity,
        hovered.current ? 0.65 : active ? 0.4 : 0.05,
        6,
        dt,
      );
    }
    if (faceMat.current) {
      faceMat.current.opacity = damp(
        faceMat.current.opacity,
        hot ? 0.16 : 0.05,
        6,
        dt,
      );
    }
  });

  // Leaving the section while the pointer is over a plate would otherwise
  // strand the hover state and the cursor, since onPointerOut can no longer
  // fire once the handlers are gone.
  useEffect(() => {
    if (inSection) return;
    hovered.current = false;
    cursor.out();
  }, [inSection, cursor]);

  return (
    <group
      ref={group}
      position={[pos.x, 0, pos.z]}
      onClick={
        inSection
          ? (e) => {
              stop(e);
              useApp.getState().openProjectAt(index);
            }
          : undefined
      }
      onPointerOver={
        inSection
          ? (e) => {
              e.stopPropagation();
              hovered.current = true;
              cursor.over();
            }
          : undefined
      }
      onPointerOut={
        inSection
          ? () => {
              hovered.current = false;
              cursor.out();
            }
          : undefined
      }
    >
      {/* substrate pad */}
      <mesh position-y={0.05}>
        <boxGeometry args={[PLATE_W + 0.22, 0.1, PLATE_D + 0.22]} />
        <meshStandardMaterial color="#0a1018" metalness={0.8} roughness={0.5} />
        <Edges
          threshold={15}
          color={accent}
          transparent
          opacity={0.24}
          toneMapped={false}
        />
      </mesh>

      {/* the die itself — the rectangle the label sits on */}
      <mesh position-y={0.26}>
        <boxGeometry args={[PLATE_W, 0.32, PLATE_D]} />
        <meshStandardMaterial
          ref={bodyMat}
          {...PACKAGE}
          emissive={accent}
          emissiveIntensity={0.05}
        />
        <Edges
          threshold={15}
          color={accent}
          transparent
          opacity={0.55}
          toneMapped={false}
        />
      </mesh>

      {/* faint accent wash across the top face */}
      <mesh position-y={0.425} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[PLATE_W - 0.1, PLATE_D - 0.1]} />
        <meshBasicMaterial
          ref={faceMat}
          color={accent}
          transparent
          opacity={0.05}
          toneMapped={false}
        />
      </mesh>

      {/* The label, lying flat on the plate.
          drei maps one world unit to 400/distanceFactor pixels, so at
          distanceFactor 4 the 420px block is 4.2 units wide — a comfortable
          fit inside a plate of PLATE_W. */}
      {labelled && (
        <Html
          transform
          wrapperClass="die-label-layer"
          rotation-x={-Math.PI / 2}
          position={[0, 0.44, 0]}
          distanceFactor={LABEL_DISTANCE_FACTOR}
          pointerEvents="auto"
          zIndexRange={[10, 0]}
          style={{ width: LABEL_PX, userSelect: "none" }}
        >
          {/* The label is the obvious thing to click, so it carries the same
              handler as the plate underneath it. */}
          <div
            role="button"
            tabIndex={0}
            aria-label={`Open ${project.name}`}
            onClick={() => useApp.getState().openProjectAt(index)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                useApp.getState().openProjectAt(index);
              }
            }}
            onPointerEnter={() => {
              hovered.current = true;
              cursor.over();
            }}
            onPointerLeave={() => {
              hovered.current = false;
              cursor.out();
            }}
            style={{
              width: LABEL_PX,
              textAlign: "center",
              cursor: "pointer",
              transition: "opacity 420ms ease",
              opacity: active ? 1 : 0.32,
            }}
          >
            {/* Bank and category read as the plate's address, so they get
                the HUD's tracking and sit between two rules like a stamp. */}
            {!narrow && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 12,
                  marginBottom: 14,
                  paddingInline: 22,
                }}
              >
                <span style={{ ...HAIRLINE, background: accent }} />
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 15,
                    letterSpacing: "0.24em",
                    textTransform: "uppercase",
                    color: accent,
                    whiteSpace: "nowrap",
                  }}
                >
                  {project.bank} · {project.category}
                </span>
                <span style={{ ...HAIRLINE, background: accent }} />
              </div>
            )}
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: narrow ? 72 : 44,
                fontWeight: 700,
                lineHeight: 1.02,
                letterSpacing: "-0.035em",
                color: "#ffffff",
                // A dark bed for contrast over a lit plate, then a wash of the
                // plate's own accent so the name reads as etched into it
                // rather than as text dropped on top.
                textShadow: `0 2px 24px rgba(0,0,0,0.95), 0 0 38px ${accent}66`,
                paddingInline: narrow ? 10 : 12,
              }}
            >
              {project.name}
            </div>
            {!narrow && (
              <>
                <span
                  style={{
                    display: "block",
                    width: 44,
                    height: 2,
                    margin: "16px auto 14px",
                    background: accent,
                    boxShadow: `0 0 12px ${accent}`,
                  }}
                />
                {/* Every plate carries its tagline; the row under the camera
                    is told apart by the whole label lifting out of its dimmed
                    rest state, not by being the only one with body copy. */}
                <div
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: 21,
                    lineHeight: 1.4,
                    color: "#c2d3e2",
                    paddingInline: 22,
                  }}
                >
                  {project.tagline}
                </div>
              </>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

export function MemoryArray() {
  const region = useApp((s) => s.region);
  const focus = useApp((s) => s.focus);
  const inSection = region === "memory";
  const narrow = useThree((s) => s.size.width / s.size.height <= 1.05);

  /**
   * The labels are DOM, laid onto the plates by a CSS 3D matrix that drei
   * derives from the camera's view and projection matrices — but not from the
   * projection *view offset*, which the rig applies to slide the framed block
   * clear of the copy over it. Every region offsets by a different amount, so
   * while a crossing interpolates between two of them the labels drift off
   * their plates by as much as the offset itself: the die is shifted, the text
   * over it is not. Hold them until the offset is steady and they line up.
   */
  const [labelled, setLabelled] = useState(false);
  useFrame(() => {
    // `settle` covers being parked on the region's last stop, where the span
    // ahead already belongs to the next region but the camera has not moved.
    const show = inSection && (!scroll.crossing || scroll.settle > 0.5);
    if (show !== labelled) setLabelled(show);
  });

  return (
    <group>
      {PROJECTS.map((p, i) => (
        <MemoryPlate
          key={p.id}
          index={i}
          // With the array framed whole there is no row to single out, so
          // none of them are dimmed as background either.
          active={inSection && (narrow || memRowOf(i) === focus)}
          inSection={inSection}
          labelled={labelled}
          narrow={narrow}
        />
      ))}
    </group>
  );
}

/* ================================================================== *
 * WARP SCHEDULER LANES — experience
 * ================================================================== */

const LANE_LEN = LANE_X1 - LANE_X0;
const LANE_MID = (LANE_X0 + LANE_X1) / 2;

function KernelLane({ index, focused }: { index: number; focused: boolean }) {
  const job = EXPERIENCE[index];
  const accent = ACCENT[job.accent];
  const railMat = useRef<THREE.MeshStandardMaterial>(null);
  const towerMat = useRef<THREE.MeshStandardMaterial>(null);
  const slotMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const wallMats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  const slots = job.bullets.length;

  useFrame((_, dt) => {
    if (railMat.current) {
      railMat.current.emissiveIntensity = damp(
        railMat.current.emissiveIntensity,
        focused ? 0.6 : job.active ? 0.14 : 0.04,
        5,
        dt,
      );
    }
    if (towerMat.current) {
      // Was pinned to job.active, which is a fact about the role (only AWS is
      // current) rather than about focus — so this cube never lit for any
      // other lane. It follows focus now; active only tints the resting level.
      towerMat.current.emissiveIntensity = damp(
        towerMat.current.emissiveIntensity,
        focused ? 0.75 : job.active ? 0.2 : 0.1,
        5,
        dt,
      );
    }
    wallMats.current.forEach((m) => {
      if (!m) return;
      m.emissiveIntensity = damp(
        m.emissiveIntensity,
        focused ? 0.6 : 0.16,
        5,
        dt,
      );
    });
    slotMats.current.forEach((m, i) => {
      if (!m) return;
      // Slots hold a fixed, slightly varied level — no looping animation.
      const step = 0.55 + hash(i * 5.3 + index * 11) * 0.45;
      m.emissiveIntensity = damp(
        m.emissiveIntensity,
        focused ? 0.3 + step * 0.55 : 0.05,
        6,
        dt,
      );
    });
  });

  return (
    <group position={[0, 0, laneZ(index)]}>
      {/* the issue rail */}
      <mesh position={[LANE_MID, 0.1, 0]}>
        <boxGeometry args={[LANE_LEN, 0.18, 1.02]} />
        <meshStandardMaterial
          ref={railMat}
          {...PACKAGE}
          emissive={accent}
          emissiveIntensity={0.05}
        />
        <Edges
          threshold={15}
          color={accent}
          transparent
          opacity={0.42}
          toneMapped={false}
        />
      </mesh>

      {/* guide walls turn the lane into a channel with real silhouette */}
      {[-1, 1].map((s, k) => (
        <mesh key={s} position={[LANE_MID, 0.28, s * 0.47]}>
          <boxGeometry args={[LANE_LEN, 0.36, 0.08]} />
          <meshStandardMaterial
            ref={(n) => {
              wallMats.current[k] = n;
            }}
            color="#0a121c"
            metalness={0.85}
            roughness={0.4}
            emissive={accent}
            emissiveIntensity={0.16}
          />
        </mesh>
      ))}

      {/* dispatch tower at the head of the lane */}
      <mesh position={[LANE_X0 - 0.9, 0.62, 0]}>
        <boxGeometry args={[0.95, 1.24, 1.0]} />
        <meshStandardMaterial
          ref={towerMat}
          {...PACKAGE}
          emissive={accent}
          emissiveIntensity={0.1}
        />
        <Edges
          threshold={15}
          color={accent}
          transparent
          opacity={0.7}
          toneMapped={false}
        />
      </mesh>

      {/* one standing slot per accomplishment */}
      {Array.from({ length: slots }).map((_, i) => {
        const x = LANE_X0 + ((i + 0.7) / slots) * LANE_LEN;
        return (
          <mesh key={i} position={[x, 0.48, 0]}>
            <boxGeometry args={[0.66, 0.62, 0.68]} />
            <meshStandardMaterial
              ref={(n) => {
                slotMats.current[i] = n;
              }}
              {...PACKAGE}
              emissive={accent}
              emissiveIntensity={0.05}
            />
            <Edges
              threshold={15}
              color={accent}
              transparent
              opacity={0.3}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function KernelLanes() {
  const region = useApp((s) => s.region);
  const focus = useApp((s) => s.focus);
  return (
    <group>
      {EXPERIENCE.map((job, i) => (
        <KernelLane
          key={job.id}
          index={i}
          focused={region === "kernels" && focus === i}
        />
      ))}
    </group>
  );
}

/* ================================================================== *
 * SM ARRAY — skills
 * Cores are extruded to a fixed, per-core height. The only change is a
 * brightness lift on the cluster being read.
 * ================================================================== */

const CORES_PER_CLUSTER = 16;

function SMCluster({ index, focused }: { index: number; focused: boolean }) {
  const cluster = SKILL_CLUSTERS[index];
  const accent = ACCENT[cluster.accent];
  const p = smPos(index);
  const cores = useRef<THREE.InstancedMesh>(null);
  const plateMat = useRef<THREE.MeshStandardMaterial>(null);
  const heat = useRef(0.3);
  const color = useRef(new THREE.Color(accent));
  const scratch = useRef(new THREE.Color());
  const dummy = useRef(new THREE.Object3D());

  // Heights are baked once — the array is a static skyline, not a wave.
  useLayoutEffect(() => {
    const mesh = cores.current;
    if (!mesh) return;
    const d = dummy.current;
    for (let i = 0; i < CORES_PER_CLUSTER; i++) {
      const cx = i % 4;
      const cz = Math.floor(i / 4);
      const h = 0.26 + hash(i * 9.1 + index * 31) * 1.15;
      d.position.set((cx - 1.5) * 0.6, 0.1 + h / 2, (cz - 1.5) * 0.6);
      d.scale.set(0.42, h, 0.42);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [index]);

  useFrame((_, dt) => {
    heat.current = damp(heat.current, focused ? 1 : 0.28, 4, dt);
    const mesh = cores.current;
    if (mesh) {
      for (let i = 0; i < CORES_PER_CLUSTER; i++) {
        const level = 0.35 + hash(i * 3.7 + index * 17) * 0.65;
        scratch.current
          .setRGB(0.05, 0.085, 0.13)
          .lerp(color.current, 0.14 + level * heat.current * 0.62);
        mesh.setColorAt(i, scratch.current);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    if (plateMat.current) {
      plateMat.current.emissiveIntensity = damp(
        plateMat.current.emissiveIntensity,
        focused ? 0.4 : 0.07,
        5,
        dt,
      );
    }
  });

  return (
    <group position={[p.x, 0, p.z]}>
      <mesh position-y={0.06}>
        <boxGeometry args={[SM_CELL.w - GUTTER, 0.1, SM_CELL.d - GUTTER]} />
        <meshStandardMaterial
          ref={plateMat}
          {...PACKAGE}
          emissive={accent}
          emissiveIntensity={0.07}
        />
        <Edges
          threshold={15}
          color={accent}
          transparent
          opacity={0.5}
          toneMapped={false}
        />
      </mesh>

      <instancedMesh
        ref={cores}
        args={[undefined, undefined, CORES_PER_CLUSTER]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.24, (s * (SM_CELL.d - GUTTER)) / 2]}>
          <boxGeometry args={[SM_CELL.w - GUTTER, 0.28, 0.12]} />
          <meshStandardMaterial
            color="#0a121c"
            metalness={0.8}
            roughness={0.4}
            emissive={accent}
            emissiveIntensity={0.28}
          />
        </mesh>
      ))}
    </group>
  );
}

export function SMArray() {
  const region = useApp((s) => s.region);
  const smHover = useApp((s) => s.smHover);
  return (
    <group>
      {SKILL_CLUSTERS.map((c, i) => (
        <SMCluster
          key={c.id}
          index={i}
          focused={region === "sm" && smHover === i}
        />
      ))}
    </group>
  );
}

/* ================================================================== *
 * L2 CACHE — about / education
 * A static resident set: each line holds a fixed level.
 * ================================================================== */

const CACHE_COLS = 26;
const CACHE_ROWS = 4;
const CACHE_N = CACHE_COLS * CACHE_ROWS;

export function L2Cache() {
  const region = useApp((s) => s.region);
  const focused = region === "cache";
  const lines = useRef<THREE.InstancedMesh>(null);
  const bodyMat = useRef<THREE.MeshStandardMaterial>(null);
  const heat = useRef(0.25);
  const color = useRef(new THREE.Color(ACCENT.cyan));
  const scratch = useRef(new THREE.Color());

  useLayoutEffect(() => {
    const mesh = lines.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const cw = (L2.w - 0.9) / CACHE_COLS;
    const cd = (L2.d - 0.9) / CACHE_ROWS;
    for (let i = 0; i < CACHE_N; i++) {
      const c = i % CACHE_COLS;
      const r = Math.floor(i / CACHE_COLS);
      dummy.position.set(
        (c - (CACHE_COLS - 1) / 2) * cw,
        0.5,
        (r - (CACHE_ROWS - 1) / 2) * cd,
      );
      dummy.scale.set(cw * 0.7, 0.05, cd * 0.62);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, dt) => {
    heat.current = damp(heat.current, focused ? 1 : 0.3, 4, dt);
    const mesh = lines.current;
    if (mesh) {
      for (let i = 0; i < CACHE_N; i++) {
        // A fixed occupancy pattern: some lines resident, most cold.
        const seed = hash(i * 13.7);
        const level = seed > 0.72 ? 0.45 + seed * 0.55 : seed * 0.16;
        scratch.current
          .setRGB(0.045, 0.08, 0.125)
          .lerp(color.current, level * heat.current);
        mesh.setColorAt(i, scratch.current);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    if (bodyMat.current) {
      bodyMat.current.emissiveIntensity = damp(
        bodyMat.current.emissiveIntensity,
        focused ? 0.3 : 0.04,
        5,
        dt,
      );
    }
  });

  return (
    <group position={[L2.x, 0, L2.z]}>
      <mesh position-y={0.24}>
        <boxGeometry args={[L2.w, 0.48, L2.d]} />
        <meshStandardMaterial
          ref={bodyMat}
          {...PACKAGE}
          emissive={ACCENT.cyan}
          emissiveIntensity={0.04}
        />
        <Edges
          threshold={15}
          color={ACCENT.cyan}
          transparent
          opacity={0.55}
          toneMapped={false}
        />
      </mesh>

      <instancedMesh
        ref={lines}
        args={[undefined, undefined, CACHE_N]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/* ================================================================== *
 * REGISTER FILE — off-clock
 * ================================================================== */

export function RegisterFile() {
  const region = useApp((s) => s.region);
  const focused = region === "registers";
  const mats = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const caps = useRef<(THREE.MeshBasicMaterial | null)[]>([]);

  useFrame((_, dt) => {
    mats.current.forEach((m) => {
      if (!m) return;
      m.emissiveIntensity = damp(
        m.emissiveIntensity,
        focused ? 0.22 : 0.05,
        5,
        dt,
      );
    });
    caps.current.forEach((m) => {
      if (!m) return;
      m.opacity = damp(m.opacity, focused ? 0.9 : 0.35, 5, dt);
    });
  });

  return (
    <group position={[REG.x, 0, REG.z]}>
      <mesh position-y={0.06}>
        <boxGeometry args={[REG.w, 0.1, REG.d]} />
        <meshStandardMaterial color="#0a1018" metalness={0.8} roughness={0.5} />
        <Edges
          threshold={15}
          color={ACCENT.pink}
          transparent
          opacity={0.4}
          toneMapped={false}
        />
      </mesh>

      {FAVORITES.map((fav, i) => {
        const accent = ACCENT[fav.accent];
        const w = REG.w / FAVORITES.length;
        const x = (i - (FAVORITES.length - 1) / 2) * w;
        return (
          <group key={fav.reg} position={[x, 0, 0]}>
            <mesh position-y={0.48}>
              <boxGeometry args={[w - GUTTER, 0.76, REG.d - GUTTER]} />
              <meshStandardMaterial
                ref={(n) => {
                  mats.current[i] = n;
                }}
                {...PACKAGE}
                emissive={accent}
                emissiveIntensity={0.05}
              />
              <Edges
                threshold={15}
                color={accent}
                transparent
                opacity={0.6}
                toneMapped={false}
              />
            </mesh>
            {/* status strip: the value currently held in the register */}
            <mesh position={[0, 0.865, 0.66]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[w - 0.8, 0.28]} />
              <meshBasicMaterial
                ref={(n) => {
                  caps.current[i] = n;
                }}
                color={accent}
                transparent
                opacity={0.35}
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ================================================================== *
 * PCIe EDGE — contact
 * ================================================================== */

const FINGERS = 28;

export function PCIeEdge() {
  const region = useApp((s) => s.region);
  const focused = region === "io";
  const mesh = useRef<THREE.InstancedMesh>(null);
  const heat = useRef(0.3);
  const color = useRef(new THREE.Color(ACCENT.yellow));
  const scratch = useRef(new THREE.Color());

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < FINGERS; i++) {
      const x = (i / (FINGERS - 1) - 0.5) * PCIE.w;
      dummy.position.set(x, 0.09, 0);
      dummy.scale.set(PCIE.w / FINGERS - 0.3, 0.12, PCIE.d - 0.3);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, dt) => {
    heat.current = damp(heat.current, focused ? 1 : 0.3, 4, dt);
    const m = mesh.current;
    if (!m) return;
    for (let i = 0; i < FINGERS; i++) {
      // Fixed per-lane level; the whole connector simply brightens on arrival.
      const level = 0.4 + hash(i * 4.1) * 0.6;
      scratch.current
        .setRGB(0.07, 0.06, 0.028)
        .lerp(color.current, level * heat.current);
      m.setColorAt(i, scratch.current);
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <group position={[PCIE.x, 0, PCIE.z]}>
      {/* connector shroud */}
      <mesh position={[0, 0.17, -(PCIE.d / 2 + 0.35)]}>
        <boxGeometry args={[PCIE.w + 0.6, 0.34, 0.55]} />
        <meshStandardMaterial
          {...PACKAGE}
          emissive={ACCENT.yellow}
          emissiveIntensity={0.1}
        />
        <Edges
          threshold={15}
          color={ACCENT.yellow}
          transparent
          opacity={0.5}
          toneMapped={false}
        />
      </mesh>

      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, FINGERS]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
