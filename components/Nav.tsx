"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function Nav({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  const ref = useRef<HTMLElement>(null);
  // スマホで横に隠れていても、今いる画面のメニューが見えるようにする
  useEffect(() => {
    ref.current?.querySelector(".active")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [path]);
  return (
    <nav className="nav" ref={ref}>
      {links.map((l) => {
        const active =
          l.href === path ||
          (l.href !== "/staff" && path.startsWith(l.href + "/")) ||
          (l.href === "/staff" && path.startsWith("/staff/players/"));
        return (
          <Link key={l.href} href={l.href} className={active ? "active" : undefined}>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
