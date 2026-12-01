"use client";

import { useRef, type ReactNode } from "react";
import { useEdgeHints } from "@/lib/useEdgeHints";

/** The research-section tab row, with an edge fade when it scrolls (UI-8). */
export default function TabStrip({ label, active, children }: { label: string; active: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEdgeHints(ref, active);
  return (
    <nav className="tabs2" aria-label={label} ref={ref}>
      {children}
    </nav>
  );
}
