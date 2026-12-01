"use client";

import { usePathname } from "next/navigation";
import { sectionFor, sectionOf } from "@/lib/nav";
import CommandPalette from "./CommandPalette";
import ThemeToggle from "./ThemeToggle";

export default function TopBar() {
  const pathname = usePathname();

  return (
    <div className="bar">
      <h1 className="page">{sectionFor(pathname).label}</h1>
      <CommandPalette />
      {!sectionOf(pathname)?.ready && <span className="note">Sample</span>}
      <ThemeToggle />
    </div>
  );
}
