"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CONVICTIONS_EVENT, loadConvictions, type UserConviction } from "@/lib/local/convictions";

/** The convictions you wrote, above the sample ones. Read from this browser. */
export default function UserConvictionList({ selectedId }: { selectedId?: string }) {
  const [list, setList] = useState<UserConviction[] | null>(null);

  useEffect(() => {
    const read = () => setList(loadConvictions());
    read();
    window.addEventListener(CONVICTIONS_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(CONVICTIONS_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);

  if (list === null) return null;
  if (list.length === 0) {
    return (
      <p className="uc-empty fine">
        None written yet. <Link href="/convictions/new">Write one</Link>, or promote a seedling below.
      </p>
    );
  }

  return (
    <>
      {list.map((c) => (
        <Link
          className="li"
          key={c.id}
          href={`/convictions/yours?id=${c.id}`}
          aria-current={c.id === selectedId ? "page" : undefined}
        >
          <div className="t">{c.title}</div>
          <div className="m2">
            <span>
              {c.tickers.length
                ? `${c.tickers.length} ticker${c.tickers.length > 1 ? "s" : ""}`
                : "no tickers"}
            </span>
            <span>{c.score} of 10</span>
          </div>
        </Link>
      ))}
    </>
  );
}
