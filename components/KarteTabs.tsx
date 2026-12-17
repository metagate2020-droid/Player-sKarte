"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

/** カルテのタブ（選択中のタブが画面内に見えるようにする） */
export function KarteTabs({ tabs, current }: { tabs: { key: string; label: string; href: string }[]; current: string }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.querySelector(".active")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [current]);
  return (
    <nav className="tabs" ref={ref}>
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} className={t.key === current ? "active" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
