"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { introFlight, startNav } from "@/lib/nav";
import { useApp } from "@/lib/store";
import { Chrome } from "./ui/Chrome";
import { Loader } from "./ui/Loader";
import { Palette } from "./ui/Palette";
import { Stage } from "./ui/Stage";
import { Toast } from "./ui/Toast";

const Scene = dynamic(() => import("./scene/Scene"), { ssr: false });

function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return !!gl;
  } catch {
    return false;
  }
}

export function App() {
  const fault = useApp((s) => s.fault);
  const booted = useApp((s) => s.booted);

  useEffect(() => startNav(), []);
  useEffect(() => {
    if (booted) introFlight();
  }, [booted]);

  useEffect(() => {
    if (!hasWebGL()) useApp.getState().set({ fault: true, ready: true });
  }, []);

  return (
    <div className="grain">
      <div className="fixed inset-0 z-0">
        {fault ? (
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(60% 60% at 70% 45%, rgb(255 90 31 / 0.18), transparent 70%), #050506",
            }}
          />
        ) : (
          <Scene />
        )}
      </div>

      {booted && (
        <>
          <Stage />
          <Chrome />
          <Palette />
          <Toast />
        </>
      )}
      <Loader />
    </div>
  );
}
