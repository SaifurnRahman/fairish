"use client";
import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { arrives, COUNTRIES, country, day, leaves, money, set, span, sum, useMounted, useShop, type Line, type Speed } from "@/lib/shop";
import { WHY } from "@/lib/why";

export function Photo({ name, alt, tall, className, eager }: { name: string; alt: string; tall?: boolean; className?: string; eager?: boolean }) {
  const [w, h, s] = tall ? [1024, 1536, 640] : [1536, 1024, 900];
  return <img className={className} src={`/photos/${name}.webp`} srcSet={`/photos/${name}-s.webp ${s}w, /photos/${name}.webp ${w}w`} sizes="(min-width: 900px) 50vw, 100vw" width={w} height={h} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" />;
}
export function CountrySelect({ label = "Send it to", className }: { label?: string; className?: string }) {
  const s = useShop(), on = useMounted(), id = useId();
  return <span className={"country " + (className ?? "")}><label htmlFor={id}>{label}</label><select id={id} value={on ? s.country : "GB"} onChange={(e) => set({ country: e.target.value, chosen: true })}>{COUNTRIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></span>;
}
/** Price, delivery and duty for these things, with the day they arrive. Shown before anyone reaches the checkout. */
export function ToYourDoor({ lines, speed = "std", big }: { lines: Line[]; speed?: Speed; big?: boolean }) {
  const s = useShop(), on = useMounted(), t = sum(lines, s.country, speed), l = leaves(), many = lines.length > 1 || lines[0]?.qty > 1;
  return (
    <div className="door" data-big={big || undefined}>
      <p className="door-total"><strong>{money(t.total, t.cur)}</strong> to your door</p>
      <CountrySelect />
      <dl>
        <div><dt>{many ? "Things" : "Price"}</dt><dd>{money(t.goods, t.cur)}</dd></div>
        <div><dt>Delivery</dt><dd>{money(t.ship, t.cur)}</dd></div>
        <div><dt>Duty</dt><dd>{t.duty ? money(t.duty, t.cur) : "None"}</dd></div>
      </dl>
      <p className="fine">{t.c.tax}. Nothing gets added later.</p>
      <p className="door-day">{on ? <>Arrives <strong>{span(arrives(t.c, speed))}</strong> if you order {l.today ? "before 2 pm today" : <>by 2 pm on {day(l.day)}</>}.</> : <>&nbsp;</>}</p>
      <Why id="price" />
    </div>
  );
}
export function Why({ id }: { id: keyof typeof WHY }) { const w = WHY[id]; return <aside className="why" aria-label="Why it's built this way"><p>{w[0]}</p><p>{w[1]}</p></aside>; }
export function Copy({ text, children, done = "Link copied" }: { text: () => string; children: ReactNode; done?: string }) {
  const [m, setM] = useState(""); return <span className="copy"><button type="button" className="link" onClick={async () => { if ((window as unknown as { fairishPreview?: boolean }).fairishPreview) { setM("This preview can't make links. The live site can."); return; } const t = text(); try { await navigator.clipboard.writeText(t); setM(done); } catch { setM(t); } setTimeout(() => setM(""), 6000); }}>{children}</button><span role="status" className="fine">{m}</span></span>;
}
export function Back({ href, children }: { href: string; children: ReactNode }) { return <Link className="back" href={href}>{children}</Link>; }
export const place = (id: string) => country(id).name;
