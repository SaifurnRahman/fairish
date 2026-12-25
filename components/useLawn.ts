"use client";
import { useEffect } from "react";
import { bus, type Line, type Pid } from "@/lib/world/bus";
type Ask = { cam: string; show?: "all" | "none" | Pid[]; fold?: number; cut?: boolean; pack?: Line[]; peel?: number; panel?: boolean };
/** Tells the lawn what this page is about, and which part of the screen is free to show it in. */
export function useLawn({ cam, show = "all", fold = 0, cut = false, pack, peel = 0, panel = true }: Ask) {
  const key = JSON.stringify([cam, show, fold, cut, pack, peel, panel]);
  useEffect(() => {
    bus.open = true; if (bus.cam !== cam || bus.to !== cam) bus.look(cam); bus.show = show; bus.fold = fold; bus.cut = cut; bus.pack = pack ?? []; bus.peel = peel; bus.tags = false;
    const fit = () => { const p = document.querySelector<HTMLElement>(".panel"), s = document.querySelector<HTMLElement>(".stage"); if (!panel || !p || !s) { bus.shiftX = bus.shiftY = 0; bus.zoom = 1; return; } if (innerWidth >= 900) { bus.shiftX = -p.offsetWidth / innerWidth / 2; bus.shiftY = 0.03; bus.zoom = Math.max(1, 1.06 / ((innerWidth - p.offsetWidth) / (innerHeight - 58))); } else { bus.shiftX = 0; bus.shiftY = (58 + (s.offsetHeight - 58) / 2) / innerHeight - 0.5; bus.zoom = 1; } };
    const over = () => { if (innerWidth < 900) { const p = document.querySelector(".panel"); if (p) bus.covered = p.getBoundingClientRect().top < 64; } }; fit(); addEventListener("resize", fit); addEventListener("scroll", over, { passive: true }); return () => { removeEventListener("scroll", over); removeEventListener("resize", fit); bus.shiftX = bus.shiftY = 0; bus.zoom = 1; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
