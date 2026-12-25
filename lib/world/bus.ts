// What the pages ask the 3D lawn to do. No three.js in here, so pages stay light.
import type { Line, Pid, Size } from "../shop";
export type Cam = { x: number; y: number; z: number; dist: number; tilt: number; az: number; sx: number; sy: number };
type Key = Cam & { m?: Partial<Cam> };
const k = (c: Partial<Key>): Key => ({ x: 0, y: 0.05, z: 0, dist: 3.4, tilt: 34, az: 0, sx: 0, sy: 0, ...c });
// sx and sy slide the picture sideways and down, as a share of the screen, so words get their own space
export const CAMS: Record<string, Key> = {
  shut: k({ y: 0.08, dist: 1.95, tilt: 27, az: -16, sx: 0.21, sy: 0.08, m: { dist: 2.7, tilt: 36, sx: 0, sy: 0.17 } }),
  open: k({ dist: 3.45, tilt: 37, az: -16, sx: 0.14, sy: 0.1, m: { dist: 6.5, tilt: 50, az: -8, sx: 0.01, sy: 0.175 } }),
  scale: k({ dist: 4.3, tilt: 88, az: 0, sx: 0.17, sy: 0.02, m: { dist: 7.6, tilt: 88, sx: 0, sy: 0.17 } }),
  blanket: k({ dist: 4.3, tilt: 48, az: -20, m: { dist: 7.6, tilt: 60, az: -8 } }),
  bag: k({ y: 0.21, dist: 1.75, tilt: 19, az: -20, m: { dist: 2.35 } }),
  tee: k({ y: 0.03, dist: 2.0, tilt: 84, m: { dist: 3.7, tilt: 86 } }),
  flask: k({ y: 0.12, dist: 1.05, tilt: 16, az: 14, m: { dist: 1.5 } }),
  mug: k({ y: 0.045, dist: 0.62, tilt: 26, az: 24, m: { dist: 0.85 } }),
  plates: k({ y: 0.02, dist: 1.05, tilt: 42, az: -12, m: { dist: 1.5 } }),
  pack: k({ y: 0.175, dist: 1.62, tilt: 15, az: 0, m: { dist: 2.3 } }),
  fold0: k({ dist: 4.6, tilt: 44, az: -18, m: { dist: 7.4, tilt: 54 } }),
  fold1: k({ dist: 4.0, tilt: 42, az: -14, m: { dist: 6.2, tilt: 52 } }),
  fold2: k({ dist: 3.2, tilt: 40, az: -10, m: { dist: 5.0, tilt: 50 } }),
  fold3: k({ dist: 2.7, tilt: 38, az: -14, m: { dist: 4.2, tilt: 48 } }),
  fold4: k({ y: 0.09, dist: 2.1, tilt: 28, az: -24, m: { dist: 3.0, tilt: 36 } }),
  done: k({ x: 0.26, y: 0.14, dist: 2.35, tilt: 20, az: 18, m: { x: 0.19, y: 0.2, dist: 4.1, tilt: 25 } }),
};
export type Fit = { chest: number; length: number; mine?: { chest: number; length: number } };
export const bus = {
  cam: "shut", to: "shut", mix: 0,           // between two cameras while the home page scrolls
  zoom: 1,                                    // step back when the free side of the page is narrow
  shiftX: 0, shiftY: 0,                       // pages with a panel push the subject into the free side
  open: false, throwAt: null as null | { power: number; dir: number }, again: false,
  fold: 0, peel: 0,
  show: "all" as "all" | "none" | Pid[], tags: false,
  pack: [] as Line[], cut: false,
  fit: { chest: 56, length: 72 } as Fit,
  covered: false, live: false,
  onOpen: new Set<() => void>(),
  tagEls: new Map<string, HTMLElement>(),
  look(name: string) { bus.cam = bus.to = name; bus.mix = 0; },
  fling(power = 1, dir = 0) { bus.throwAt = { power, dir }; },
};
export type { Line, Pid, Size };
