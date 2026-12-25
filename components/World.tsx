"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { bus } from "@/lib/world/bus";
/** The lawn behind every page. Words load first, this comes after. If it can't run, a still photo takes its place. */
export default function World() {
  const ref = useRef<HTMLCanvasElement>(null), [state, setState] = useState<"wait" | "on" | "off">("wait"), path = usePathname();
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    if (path !== "/" || matchMedia("(prefers-reduced-motion: reduce)").matches) bus.open = true;
    const go = () => import("@/lib/world/stage").then(async (m) => { if (dead || !ref.current) return; stop = await m.start(ref.current, { reduced: matchMedia("(prefers-reduced-motion: reduce)").matches, onReady: () => setState("on"), onFail: () => setState("off") }); if (dead) stop?.(); }).catch(() => setState("off"));
    const idle = typeof window.requestIdleCallback === "function", id = idle ? window.requestIdleCallback(go, { timeout: 700 }) : (setTimeout(go, 200) as unknown as number);
    return () => { dead = true; if (idle) window.cancelIdleCallback(id); else clearTimeout(id); stop?.(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // stop drawing while a page covers the lawn completely
  useEffect(() => {
    bus.covered = false; const els = [...document.querySelectorAll(".lawn")]; if (!els.length) { bus.covered = true; return; }
    const seen = new Set<Element>(), io = new IntersectionObserver((e) => { e.forEach((x) => (x.isIntersecting ? seen.add(x.target) : seen.delete(x.target))); bus.covered = seen.size === 0; }); els.forEach((e) => io.observe(e)); return () => io.disconnect();
  }, [path]);
  useEffect(() => { document.documentElement.dataset.world = state; }, [state]);
  return <div className="world" data-state={state} aria-hidden="true"><canvas ref={ref} /></div>;
}
