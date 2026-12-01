"use client";

import Link from "next/link";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { NAV, sectionFor } from "@/lib/nav";
import { useEdgeHints } from "@/lib/useEdgeHints";

export default function Nav() {
  const pathname = usePathname();
  const current = sectionFor(pathname).href;
  // At phone width the rail is one sideways row; fade the edge that has more.
  const ref = useRef<HTMLElement>(null);
  useEdgeHints(ref, current);

  return (
    <nav className="nav" aria-label="Sections" ref={ref}>
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.href === current ? "page" : undefined}
        >
          <svg className="ic" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={item.icon} />
          </svg>
          {item.label}
          {!item.ready && (
            <span className="navsoon" title="Not finished yet">
              soon
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
