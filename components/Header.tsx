"use client";
import Link from "next/link"; import { usePathname } from "next/navigation"; import { useEffect, useState } from "react";
import Logo from "./Logo"; import { count, useMounted, useShop } from "@/lib/shop";
export default function Header() {
  const path = usePathname(), s = useShop(), on = useMounted(), n = on ? count(s.bag) : 0, [top, setTop] = useState(true);
  useEffect(() => { const f = () => { const m = document.querySelector(".solid"); setTop(path === "/" && (!m || m.getBoundingClientRect().top > 70)); }; f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, [path]);
  return (
    <header className="head" data-over={top || undefined}>
      <Link href="/" className="head-logo" aria-label="Fairish, home"><Logo /></Link>
      <nav aria-label="Main"><Link href="/shop/" aria-current={path.startsWith("/shop") ? "page" : undefined}>The list</Link><Link href="/bag/" aria-current={path.startsWith("/bag") ? "page" : undefined}>Bag{n ? <span className="n">{n}</span> : null}{n ? <span className="sr"> things</span> : null}</Link></nav>
    </header>
  );
}
