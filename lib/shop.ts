// Everything the shop knows: products, countries, dates and the bag.
// Products follow Shopify's shape (handle, title, variants, options) so a real store can replace this file.
"use client";
import { useSyncExternalStore } from "react";

export type Cur = "GBP" | "EUR" | "USD" | "CAD" | "AUD" | "AED";
export type Pid = "blanket" | "bag" | "tee" | "flask" | "mug" | "plates";
export type Size = "S" | "M" | "L" | "XL";
export type Money = Record<Cur, number>;
export type Product = {
  id: Pid; title: string; line: string; price: Money; kg: number; litres: number; size: string; photo: string; alt: string;
  words: string[]; facts: [string, string][]; care: string; sizes?: { id: Size; chest: number; length: number; left: number }[]; left: number;
};
const m = (GBP: number, EUR: number, USD: number, CAD: number, AUD: number, AED: number): Money => ({ GBP, EUR, USD, CAD, AUD, AED });

export const PRODUCTS: Product[] = [
  { id: "blanket", title: "The Blanket", line: "Soft on top, waxed underneath, so wet grass stays under you.", price: m(96, 115, 125, 170, 190, 460), kg: 1.5, litres: 0, left: 24,
    size: "140 × 200 cm open. 36 × 52 × 9 cm folded.", photo: "fold", alt: "Two people folding the gingham blanket in a windy park",
    words: ["Room for four people sitting, or two lying down and one dog who ignores the plan.", "Every square is 5 cm. Put anything on it and you can count how big it is."],
    facts: [["Top", "Brushed cotton gingham"], ["Middle", "4 mm padding"], ["Underneath", "Waxed cotton, butter yellow"], ["Edge", "Beetroot cotton binding"], ["In the box", "The blanket and its carry strap"], ["Weight", "1.5 kg"]],
    care: "Shake it, hang it, sponge it. Don't machine wash it, the wax comes off." },
  { id: "bag", title: "The Carry Bag", line: "Twenty-four litres of waxed canvas that stands up by itself.", price: m(84, 99, 110, 148, 165, 400), kg: 0.9, litres: 0, left: 17,
    size: "42 cm wide, 34 cm tall, 17 cm deep.", photo: "bag", alt: "A woman carrying the beetroot canvas bag on her shoulder along a wet park path",
    words: ["The handles are long enough for a coat sleeve.", "The bottom is doubled, so you can put it down on wet ground and not think about it."],
    facts: [["Outside", "Waxed cotton canvas"], ["Inside", "Butter yellow cotton lining"], ["Handles", "Cotton webbing, 20 cm drop"], ["Holds", "24 litres"], ["Weight", "0.9 kg"]],
    care: "Wipe it with a cold damp cloth. Rewax it once a year if it gets rained on a lot." },
  { id: "tee", title: "The Heavy Tee", line: "Thick cotton that keeps its shape under a jumper and without one.", price: m(38, 45, 49, 66, 75, 180), kg: 0.28, litres: 2.2, left: 40,
    size: "S to XL. Measure yours and we'll match it.", photo: "tee-him", alt: "A man in a park wearing the green Fairish tee",
    words: ["Cut a little boxy, with a thick ribbed collar that doesn't go wavy.", "Not sure about size? Lay your favourite one next to it."],
    facts: [["Fabric", "Cotton jersey, 260 gsm"], ["Fit", "Regular, slightly boxy"], ["Print", "Water-based ink"], ["Weight", "280 g in size M"]],
    care: "Wash at 30, inside out. Hang it to dry.",
    sizes: [{ id: "S", chest: 53, length: 70, left: 8 }, { id: "M", chest: 56, length: 72, left: 14 }, { id: "L", chest: 60, length: 74, left: 3 }, { id: "XL", chest: 64, length: 76, left: 0 }] },
  { id: "flask", title: "The Flask", line: "Tea that is still hot when the rain stops.", price: m(32, 38, 42, 56, 64, 155), kg: 0.42, litres: 1.9, left: 31,
    size: "26 cm tall, 7.5 cm wide. Holds 750 ml.", photo: "flask", alt: "The green flask and a yellow enamel mug of tea on the blanket",
    words: ["Three mugs of tea, or one person having a very good afternoon.", "The lid is a cup, for when nobody remembered the mugs."],
    facts: [["Body", "Steel, double wall"], ["Holds", "750 ml"], ["Lid", "Doubles as a cup"], ["Weight", "420 g"]], care: "Wash by hand. Leave the lid off to dry." },
  { id: "mug", title: "The Mug", line: "Enamel, so it survives being sat on.", price: m(14, 17, 18, 25, 28, 68), kg: 0.14, litres: 0.8, left: 60,
    size: "8 cm tall, 8.5 cm wide. Holds 350 ml.", photo: "flask", alt: "A yellow enamel mug of tea next to the green flask",
    words: ["It chips before it breaks, and it looks better for it."],
    facts: [["Made of", "Enamel on steel"], ["Holds", "350 ml"], ["Weight", "140 g"]], care: "Dishwasher is fine. Microwave is not." },
  { id: "plates", title: "The Plates", line: "Four flat ones that don't fold when you lift them.", price: m(36, 43, 47, 63, 72, 172), kg: 1.0, litres: 3.5, left: 22,
    size: "Four plates, 24 cm wide.", photo: "plates", alt: "Four enamel plates with bread, cheese and tomatoes on the gingham blanket, seen from above",
    words: ["Set of four. They stack to 4 cm, so they stand on their side in the bag."],
    facts: [["Made of", "Enamel on steel"], ["In the set", "Four, 24 cm"], ["Weight", "1 kg the set"]], care: "Dishwasher is fine. Microwave is not." },
];
export const product = (id: string) => PRODUCTS.find((p) => p.id === id)!;

export type Country = { id: string; name: string; cur: Cur; std: [number, number]; exp: [number, number]; ship: number; fast: number; duty: "none" | "eu" | number; tax: string; zones: string[] };
// Sample rates. A real store would read these from its own shipping and duty settings.
export const COUNTRIES: Country[] = [
  { id: "GB", name: "United Kingdom", cur: "GBP", std: [2, 3], exp: [1, 1], ship: 4, fast: 9, duty: "none", tax: "UK VAT is in the price", zones: ["Europe/London", "Europe/Belfast"] },
  { id: "IE", name: "Ireland", cur: "EUR", std: [3, 5], exp: [2, 2], ship: 9, fast: 19, duty: "eu", tax: "Irish VAT is in the price", zones: ["Europe/Dublin"] },
  { id: "DE", name: "Germany", cur: "EUR", std: [4, 6], exp: [2, 3], ship: 9, fast: 19, duty: "eu", tax: "German VAT is in the price", zones: ["Europe/Berlin"] },
  { id: "FR", name: "France", cur: "EUR", std: [4, 6], exp: [2, 3], ship: 9, fast: 19, duty: "eu", tax: "French VAT is in the price", zones: ["Europe/Paris"] },
  { id: "NL", name: "Netherlands", cur: "EUR", std: [3, 5], exp: [2, 3], ship: 9, fast: 19, duty: "eu", tax: "Dutch VAT is in the price", zones: ["Europe/Amsterdam"] },
  { id: "PT", name: "Portugal", cur: "EUR", std: [5, 7], exp: [3, 4], ship: 9, fast: 22, duty: "eu", tax: "Portuguese VAT is in the price", zones: ["Europe/Lisbon"] },
  { id: "US", name: "United States", cur: "USD", std: [6, 8], exp: [3, 4], ship: 14, fast: 29, duty: 0.1, tax: "Sales tax is in the price", zones: ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Phoenix", "America/Detroit"] },
  { id: "CA", name: "Canada", cur: "CAD", std: [6, 9], exp: [3, 5], ship: 19, fast: 39, duty: 0.08, tax: "GST is in the price", zones: ["America/Toronto", "America/Vancouver", "America/Edmonton", "America/Winnipeg", "America/Halifax"] },
  { id: "AU", name: "Australia", cur: "AUD", std: [7, 10], exp: [4, 6], ship: 22, fast: 45, duty: "none", tax: "GST is in the price", zones: ["Australia/Sydney", "Australia/Melbourne", "Australia/Brisbane", "Australia/Perth", "Australia/Adelaide"] },
  { id: "AE", name: "United Arab Emirates", cur: "AED", std: [5, 7], exp: [3, 4], ship: 55, fast: 95, duty: 0.05, tax: "VAT is in the price", zones: ["Asia/Dubai"] },
];
export const country = (id: string) => COUNTRIES.find((c) => c.id === id) ?? COUNTRIES[0];
export const isEU = (id: string) => country(id).duty === "eu";

export function money(n: number, cur: Cur) {
  const whole = Math.abs(n - Math.round(n)) < 0.005;
  return new Intl.NumberFormat("en-GB", { style: "currency", currency: cur, currencyDisplay: "narrowSymbol", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(n).replace(/^AED\s?/, "AED ");
}

// ---- dates -------------------------------------------------------------------------------------
const key = (d: Date) => d.toISOString().slice(0, 10);
const utc = (y: number, mo: number, d: number) => new Date(Date.UTC(y, mo, d));
const add = (d: Date, n: number) => new Date(d.getTime() + n * 864e5);
/** Days the Edinburgh workroom is shut, with the day off in lieu when one lands on a weekend. */
function shut(y: number) {
  const s = new Set<string>(), put = (ds: Date[]) => { for (let d of ds) { while (d.getUTCDay() % 6 === 0 || s.has(key(d))) d = add(d, 1); s.add(key(d)); } };
  put([utc(y, 0, 1), utc(y, 0, 2)]); put([utc(y, 11, 25), utc(y, 11, 26)]);
  const first = (mo: number) => { let d = utc(y, mo, 1); while (d.getUTCDay() !== 1) d = add(d, 1); return d; }; s.add(key(first(4))); s.add(key(first(7)));
  return s;
}
const works = (d: Date) => d.getUTCDay() % 6 !== 0 && !shut(d.getUTCFullYear()).has(key(d));
const step = (d: Date, n: number) => { while (n > 0) { d = add(d, 1); if (works(d)) n--; } return d; };
/** The next day a parcel leaves: today if it is a working day before 2 pm in Edinburgh, else the next working day. */
export function leaves(now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  let d = utc(+p.year, +p.month - 1, +p.day); const today = key(d); if (!(works(d) && +p.hour < 14)) d = step(d, 1);
  return { day: d, today: key(d) === today };
}
export function arrives(c: Country, speed: "std" | "exp", now = new Date()): [Date, Date] { const l = leaves(now).day, r = c[speed]; return [step(l, r[0]), step(l, r[1])]; }
export const day = (d: Date, long = false) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: long ? "long" : "short", day: "numeric", month: long ? "long" : "short" }).format(d).replace(",", "");
export const span = ([a, b]: [Date, Date], long = false) => (key(a) === key(b) ? day(a, long) : `${day(a, long)} to ${day(b, long)}`);
export const later = (d: Date, n: number) => add(d, n);

// ---- the bag -----------------------------------------------------------------------------------
export type Line = { id: Pid; size?: Size; qty: number };
export type Speed = "std" | "exp";
export type Order = { ref: string; at: string; lines: Line[]; country: string; speed: Speed; total: number; note?: string; name: string; email: string; address: string; status: "packing" | "cancelled"; from: string; to: string; leaves: string };
export type Shop = {
  country: string; chosen: boolean; bag: Line[]; unit: "cm" | "in"; chest?: number; length?: number; room: "same" | "loose"; saved: Line[];
  email: string; name: string; line1: string; city: string; post: string; speed: Speed; gift: boolean; note: string; step: number; order?: Order;
};
const EMPTY: Shop = { country: "GB", chosen: false, bag: [], unit: "cm", room: "same", saved: [], email: "", name: "", line1: "", city: "", post: "", speed: "std", gift: false, note: "", step: 1 };
const KEY = "fairish"; let state = EMPTY, loaded = false; const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return; loaded = true;
  try { const s = localStorage.getItem(KEY); if (s) state = { ...EMPTY, ...JSON.parse(s) }; } catch {}
  if (!state.chosen) { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; const c = COUNTRIES.find((x) => x.zones.includes(z)); if (c) state = { ...state, country: c.id }; } catch {} }
}
export function get() { load(); return state; }
export function set(p: Partial<Shop>) { load(); state = { ...state, ...p }; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} subs.forEach((f) => f()); }
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useShop = () => useSyncExternalStore(sub, get, () => EMPTY);
export const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);
export const watch = sub;

const same = (a: Line, b: Line) => a.id === b.id && a.size === b.size;
export function put(l: Line) { const bag = get().bag, i = bag.findIndex((x) => same(x, l)); set({ bag: i < 0 ? [...bag, l] : bag.map((x, j) => (j === i ? { ...x, qty: Math.min(9, x.qty + l.qty) } : x)) }); }
export function setQty(l: Line, qty: number) { set({ bag: qty < 1 ? get().bag.filter((x) => !same(x, l)) : get().bag.map((x) => (same(x, l) ? { ...x, qty: Math.min(9, qty) } : x)) }); }
export const count = (b: Line[]) => b.reduce((n, l) => n + l.qty, 0);

export function sum(lines: Line[], cid: string, speed: Speed = "std") {
  const c = country(cid), cur = c.cur, goods = lines.reduce((n, l) => n + product(l.id).price[cur] * l.qty, 0);
  const kinds = new Set(lines.map((l) => l.id)).size, ship = lines.length ? (speed === "std" ? c.ship : c.fast) : 0;
  const duty = !lines.length || c.duty === "none" ? 0 : c.duty === "eu" ? (goods <= 150 ? 3 * kinds : Math.round(goods * 10) / 100) : Math.round(goods * c.duty * 100) / 100;
  const kg = lines.reduce((n, l) => n + product(l.id).kg * l.qty, 0), litres = lines.reduce((n, l) => n + product(l.id).litres * l.qty, 0);
  return { c, cur, goods, ship, duty, total: goods + ship + duty, kg, litres, full: litres / 20 };
}
/** A link that carries what is in the bag and nothing about the person. */
export const shareHash = (b: Line[]) => "#b=" + b.map((l) => [l.id, l.size ?? "", l.qty].join(".")).join("_");
export function readShare(h: string): Line[] | null {
  const x = h.match(/#b=([\w.]+)/); if (!x) return null;
  const out: Line[] = []; for (const s of x[1].split("_")) { const [id, size, q] = s.split("."), p = PRODUCTS.find((y) => y.id === id), qty = Math.min(9, Math.max(1, parseInt(q) || 1)); if (!p) continue; if (p.sizes) { if (!p.sizes.some((z) => z.id === size)) continue; out.push({ id: p.id, size: size as Size, qty }); } else out.push({ id: p.id, qty }); }
  return out.length ? out : null;
}

/** Which size is closest to a tee the person already likes. */
export function match(chest: number, length: number, room: "same" | "loose") {
  const want = chest + (room === "loose" ? 4 : 0), S = product("tee").sizes!;
  return S.map((s) => ({ s, off: Math.abs(s.chest - want) + 0.35 * Math.abs(s.length - length) })).sort((a, b) => a.off - b.off)[0].s;
}
export const inch = (cm: number) => Math.round((cm / 2.54) * 4) / 4;
