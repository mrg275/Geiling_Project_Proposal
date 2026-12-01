"use client";

import { usePathname } from "next/navigation";
import { sectionFor, sectionOf } from "@/lib/nav";
import CommandPalette from "./CommandPalette";
import ThemeToggle from "./ThemeToggle";

/** The ticker a security page is about, from the path.
 *
 *  `/securities/AAPL` is a page about Apple, not a page about "Securities": on
 *  a phone the section name was the first thing on screen and then the rail
 *  said it again, so the ticker — the one word identifying what you are looking
 *  at — came third, below the fold's most valuable inch. The page itself has
 *  already normalised the spelling (BRK.B redirects to BRK-B), so whatever is
 *  in the path is the canonical symbol.
 */
function tickerIn(pathname: string): string | null {
  const match = /^\/securities\/([^/?#]+)/.exec(pathname);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]).toUpperCase();
  } catch {
    return match[1].toUpperCase();
  }
}

export default function TopBar() {
  const pathname = usePathname();
  const ticker = tickerIn(pathname);

  return (
    <div className="bar">
      <h1 className="page">{ticker ?? sectionFor(pathname).label}</h1>
      <CommandPalette />
      {!sectionOf(pathname)?.ready && <span className="note">Sample</span>}
      <ThemeToggle />
    </div>
  );
}
