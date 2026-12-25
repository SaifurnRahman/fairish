"use client";
import Link from "next/link"; import { useEffect, useMemo, useState } from "react";
import { bus, type Line, type Pid } from "@/lib/world/bus";
import { inch, match, product, put, set, useMounted, useShop, type Size } from "@/lib/shop";
import { Back, Photo, ToYourDoor, Why } from "@/components/ui"; import { useLawn } from "@/components/useLawn";

const FITS: { id: Pid; label: string; line: Line }[] = [{ id: "plates", label: "The plates", line: { id: "plates", qty: 1 } }, { id: "flask", label: "The flask", line: { id: "flask", qty: 1 } }, { id: "mug", label: "Two mugs", line: { id: "mug", qty: 2 } }, { id: "tee", label: "Two tees", line: { id: "tee", size: "M", qty: 2 } }];
export default function Product({ id }: { id: string }) {
  const p = product(id), s = useShop(), on = useMounted(), [size, setSize] = useState<Size | undefined>(p.sizes ? "M" : undefined), [added, setAdded] = useState(false), [need, setNeed] = useState(false);
  const [mode, setMode] = useState<"" | "under" | "fold">(""), [fits, setFits] = useState<Pid[]>([]); const line: Line = { id: p.id, size, qty: 1 }, sz = p.sizes?.find((z) => z.id === size);
  const pack = useMemo(() => FITS.filter((f) => fits.includes(f.id)).map((f) => f.line), [fits]);
  useLawn({ cam: id === "blanket" && mode === "fold" ? "fold4" : id === "bag" && fits.length ? "pack" : id, show: id === "blanket" ? "none" : id === "tee" ? ["tee"] : id === "bag" ? ["bag"] : id === "plates" ? ["plates", "mug"] : ["flask", "mug", "plates"], fold: id === "blanket" && mode === "fold" ? 4 : 0, peel: mode === "under" ? 1 : 0, cut: fits.length > 0, pack });
  useEffect(() => { if (id !== "tee" || !sz) return; bus.fit = { chest: sz.chest, length: sz.length, mine: on && s.chest && s.length ? { chest: s.chest, length: s.length } : undefined }; return () => { bus.fit = { chest: 56, length: 72 }; }; }, [id, sz, on, s.chest, s.length]);
  const gone = sz?.left === 0; const add = () => { if (gone) { setNeed(true); return; } put(line); setAdded(true); };
  return (
    <>
      <div className="split">
        <div className="stage lawn"><p className="stage-hint">{id === "tee" ? "Shown at true size. Squares are 5 cm." : "Drag to turn it. Squares are 5 cm."}</p><p className="no3d"><Photo name={id === "tee" ? "tee-flat" : p.photo} tall={["bag", "tee"].includes(id)} alt={p.alt} eager /></p></div>
        <section className="panel"><div className="panel-in">
          <Back href="/shop/">The list</Back>
          <h1>{p.title}</h1><p className="lede">{p.line}</p>
          {p.sizes && <Sizes size={size!} pick={(z) => { setSize(z); setAdded(false); setNeed(false); }} />}
          {id === "blanket" && <div className="chips" role="group" aria-label="Look closer"><button type="button" className="chip" aria-pressed={mode === "under"} onClick={() => setMode(mode === "under" ? "" : "under")}>Look underneath</button><button type="button" className="chip" aria-pressed={mode === "fold"} onClick={() => setMode(mode === "fold" ? "" : "fold")}>Fold it up</button><p className="fine">{mode === "under" ? "Waxed cotton. Water stays on the outside." : mode === "fold" ? "36 × 52 × 9 cm with the strap on." : "140 × 200 cm. That's 28 squares by 40."}</p></div>}
          {id === "bag" && <div className="fits"><h2>What fits?</h2><div className="chips" role="group" aria-label="Put things in the bag">{FITS.map((f) => <button key={f.id} type="button" className="chip" aria-pressed={fits.includes(f.id)} onClick={() => setFits((x) => (x.includes(f.id) ? x.filter((y) => y !== f.id) : [...x, f.id]))}>{f.label}</button>)}</div><p className="fine" aria-live="polite">{fits.length === 0 ? "Drop something in and look through the side." : fits.length === 4 ? "All of that, and you can still carry it with one hand." : "Still room."}</p></div>}
          <ToYourDoor lines={[line]} />
          <div className="buy"><button type="button" className="btn green wide" onClick={add}>{added ? "Add another" : gone ? `Size ${size} is gone` : "Put it in the bag"}</button>{added && <Link className="btn line wide" href="/bag/">See your bag</Link>}</div>
          <p className="said" role="status">{added ? `${p.title}${size ? `, size ${size},` : ""} is in your bag.` : need ? `Size ${size} is back on 14 January. ${size === "XL" ? "L is 4 cm narrower across the chest." : ""}` : ""}</p>
          <p className="returns"><strong>Changed your mind?</strong> Send it back within 30 days, even if it's been rained on. We pay the postage.</p><Why id="returns" />
        </div></section>
      </div>
      {id === "tee" && <section className="solid people"><div className="wrap">
        <figure><Photo name="tee-him-cut" alt="A bearded man wearing the green tee in size L" tall /><figcaption><b>He wears L</b>183 cm tall, 102 cm chest</figcaption></figure>
        <figure><Photo name="tee-her-cut" alt="A woman with curly copper hair wearing the green tee in size S" tall /><figcaption><b>She wears S</b>170 cm tall, 88 cm chest, likes it loose</figcaption></figure>
        <div className="people-t"><h2>Same tee, two people</h2><p>Height and chest are here because "model wears M" tells you nothing on its own.</p></div>
      </div></section>}
      <section className="solid about"><div className="wrap about-in">
        <div className="about-pics">{id === "tee" ? <Photo name="tee-flat" tall alt="The green tee laid flat, seen from above" /> : id === "bag" ? <><Photo name="label" alt="Raindrops on the waxed canvas around the woven Fairish label" /><Photo name="bag" tall alt={p.alt} /></> : id === "blanket" ? <><Photo name="fold" alt={p.alt} /><Photo name="carry" tall alt="A man carrying the strapped blanket down a wet park path" /></> : <Photo name={p.photo} alt={p.alt} />}</div>
        <div className="about-t"><h2>What it is</h2>{p.words.map((w) => <p key={w}>{w}</p>)}<dl className="facts">{[["Size", p.size], ...p.facts].map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl><h3>Looking after it</h3><p>{p.care}</p></div>
      </div></section>
    </>
  );
}

function Sizes({ size, pick }: { size: Size; pick: (s: Size) => void }) {
  const s = useShop(), on = useMounted(), Z = product("tee").sizes!, unit = on ? s.unit : "cm", show = (cm?: number) => (cm == null ? "" : unit === "cm" ? String(Math.round(cm * 10) / 10) : String(inch(cm))), [c, setC] = useState(""), [l, setL] = useState(""), [open, setOpen] = useState(false);
  useEffect(() => { if (on) { setC(show(s.chest)); setL(show(s.length)); if (s.chest) setOpen(true); } }, [on, unit]); // eslint-disable-line react-hooks/exhaustive-deps
  const cm = (v: string) => { const n = parseFloat(v.replace(",", ".")); return isFinite(n) ? (unit === "cm" ? n : n * 2.54) : NaN; }, okC = (n: number) => n >= 38 && n <= 80, okL = (n: number) => n >= 50 && n <= 95;
  const save = (a: string, b: string, room = s.room) => { const x = cm(a), y = cm(b); if (okC(x) && okL(y)) { set({ chest: x, length: y, room }); pick(match(x, y, room).id); } else set({ chest: undefined, length: undefined, room }); };
  const z = Z.find((x) => x.id === size)!, has = on && !!s.chest && !!s.length, dc = has ? z.chest - s.chest! : 0, dl = has ? z.length - s.length! : 0, best = has ? match(s.chest!, s.length!, s.room) : null;
  const say = (d: number, a: string, b: string) => (Math.abs(d) < 0.75 ? "" : `${unit === "cm" ? Math.round(Math.abs(d)) + " cm" : inch(Math.abs(d)) + " in"} ${d > 0 ? a : b}`), parts = [say(dc, "wider", "narrower"), say(dl, "longer", "shorter")].filter(Boolean);
  return (
    <div className="sizes">
      <div className="size-row" role="radiogroup" aria-label="Size">{Z.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === size} className="size" data-gone={x.left === 0 || undefined} onClick={() => pick(x.id)}><b>{x.id}</b><span>{x.left === 0 ? "back 14 Jan" : x.left < 5 ? `${x.left} left` : `${x.chest} cm`}</span></button>)}</div>
      <Why id="sold" />
      {!open ? <button type="button" className="link" onClick={() => setOpen(true)}>Not sure? Lay yours next to it</button> : (
        <div className="lay"><h2>Lay yours next to it</h2><p className="fine">Put a tee you like on the floor. Measure straight across, armpit to armpit, then from the collar to the bottom.</p>
          <div className="lay-in"><label>Across<input inputMode="decimal" value={c} placeholder={unit === "cm" ? "55" : "21.5"} onChange={(e) => { setC(e.target.value); save(e.target.value, l); }} /></label><label>Top to bottom<input inputMode="decimal" value={l} placeholder={unit === "cm" ? "71" : "28"} onChange={(e) => { setL(e.target.value); save(c, e.target.value); }} /></label>
            <button type="button" className="unit" onClick={() => { const u = unit === "cm" ? "in" : "cm"; set({ unit: u }); }} aria-label={`Switch to ${unit === "cm" ? "inches" : "centimetres"}`}>{unit}</button></div>
          <div className="chips" role="group" aria-label="How should it fit"><button type="button" className="chip" aria-pressed={s.room === "same"} onClick={() => save(c, l, "same")}>Same as mine</button><button type="button" className="chip" aria-pressed={s.room === "loose"} onClick={() => save(c, l, "loose")}>A bit looser</button></div>
          <p className="verdict" role="status">{best ? <><strong>{best.id === size ? `Take ${size}.` : `${size} is not the closest. ${best.id} is.`}</strong> {size} is {parts.length ? parts.join(" and ") + " than yours" : "the same as yours, near enough"}.{z.left === 0 ? " It's back on 14 January." : ""} The dashed line is yours.</> : c && l ? "Those numbers look odd for a tee. Measure flat, one side only." : ""}</p><Why id="size" /></div>)}
    </div>
  );
}
