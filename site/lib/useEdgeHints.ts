"use client";

import { useEffect, type RefObject } from "react";

/** A row that scrolls sideways says so. Sets data-more="left", "right" or
 *  "both" on the element while there is more to see in that direction, which
 *  the stylesheet turns into a fade at that edge, and scrolls the current
 *  item (aria-current) into view so the active tab is never the clipped one.
 *  Nothing is set when the row fits, so wide screens are unchanged. */
export function useEdgeHints(ref: RefObject<HTMLElement | null>, key?: unknown) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const left = el.scrollLeft > 2;
      const right = max - el.scrollLeft > 2;
      const v = left && right ? "both" : left ? "left" : right ? "right" : null;
      if (v) el.setAttribute("data-more", v);
      else el.removeAttribute("data-more");
    };

    const current = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (current && el.scrollWidth > el.clientWidth) {
      const box = el.getBoundingClientRect();
      const cur = current.getBoundingClientRect();
      const target = cur.left - box.left + el.scrollLeft - (el.clientWidth - cur.width) / 2;
      el.scrollLeft = Math.max(0, target);
    }
    update();

    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [ref, key]);
}
