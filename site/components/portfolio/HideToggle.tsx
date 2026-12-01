"use client";

import { useEffect, useState } from "react";

const KEY = "conviction-hide";

/** Hides every dollar amount on the page (class "amt"). Percentages stay. The
 *  choice is remembered in this browser, and an inline script in the document
 *  head applies it before first paint so amounts never flash. */
export default function HideToggle() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    setHidden(document.documentElement.getAttribute("data-hide") === "1");
  }, []);

  function toggle() {
    const next = !hidden;
    setHidden(next);
    if (next) document.documentElement.setAttribute("data-hide", "1");
    else document.documentElement.removeAttribute("data-hide");
    try {
      localStorage.setItem(KEY, next ? "1" : "0");
    } catch {
      // Storage blocked: the choice just will not persist.
    }
  }

  return (
    <button
      type="button"
      className="eye"
      onClick={toggle}
      aria-pressed={hidden}
      aria-label={hidden ? "Show dollar amounts" : "Hide dollar amounts"}
      title={hidden ? "Show amounts" : "Hide amounts"}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" />
        <circle cx="12" cy="12" r="3" />
        {hidden && <path d="M3 3l18 18" />}
      </svg>
    </button>
  );
}
