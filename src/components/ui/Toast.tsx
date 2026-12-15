"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect } from "react";
import { useApp } from "@/lib/store";

export function Toast() {
  const toast = useApp((s) => s.toast);
  const set = useApp((s) => s.set);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => set({ toast: null }), 2200);
    return () => clearTimeout(t);
  }, [toast, set]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            className="glass flex items-center gap-2.5 rounded-full px-4 py-2 text-[13px] text-ink"
          >
            <span className="size-1.5 rounded-full bg-ember" />
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
