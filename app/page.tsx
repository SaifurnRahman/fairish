"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { bus } from "@/lib/world/bus";
import { arrives, money, PRODUCTS, span, sum, useMounted, useShop } from "@/lib/shop";
import { CountrySelect, Photo, Why } from "@/components/ui";
import { List } from "@/components/List";

const WIDE: Record<string, string> = { blanket: "140 × 200 cm", bag: "42 cm wide", tee: "56 cm across in M", flask: "26 cm tall", mug: "8 cm tall", plates: "24 cm wide" };
export default function Home() {
  const s = useShop(), on = useMounted(), [open, setOpen] = useState(false), [throws, setThrows] = useState(0), tags = useRef<HTMLUListElement>(null);
  useEffect(() => {
    setOpen(bus.open); bus.show = "all"; bus.fold = 0; bus.cut = false; bus.pack = []; bus.peel = 0; bus.tags = true; bus.shiftX = bus.shiftY = 0;
    const o = () => { setOpen(true); }; bus.onOpen.add(o);
    tags.current?.querySelectorAll<HTMLElement>("[data-tag]").forEach((e) => bus.tagEls.set(e.dataset.tag!, e));
    const scroll = () => { const a = document.getElementById("squares"); if (!a) return; const r = a.getBoundingClientRect(), h = innerHeight, from = bus.open ? "open" : "shut", t = 1 - r.top / h; if (t > 0.12 && !bus.open) bus.fling(1, 0);
      document.documentElement.style.setProperty("--t", String(Math.min(1, Math.max(0, t * 2.6)))); const end = document.getElementById("end")?.getBoundingClientRect().top ?? 9e9; if (end < h) { bus.cam = bus.to = "open"; bus.mix = 0; bus.shiftY = 0.13; bus.shiftX = -0.05; } else { bus.shiftX = bus.shiftY = 0; bus.cam = from; bus.to = "scale"; bus.mix = Math.min(1, Math.max(0, t * 1.15 - 0.1)); } document.documentElement.dataset.scale = bus.mix > 0.6 && end >= h ? "on" : "off"; };
    scroll(); const c = () => requestAnimationFrame(scroll); bus.onOpen.add(c); addEventListener("scroll", scroll, { passive: true });
    // nobody has to find the button: after a while the wind does it
    const w = setTimeout(() => { if (!bus.open && scrollY < 40 && bus.live) bus.fling(0.9, 0.2); }, 9000);
    return () => { clearTimeout(w); bus.onOpen.delete(o); bus.onOpen.delete(c); removeEventListener("scroll", scroll); bus.tagEls.clear(); bus.tags = false; delete document.documentElement.dataset.scale; document.documentElement.style.removeProperty("--t"); };
  }, []);
  const throwIt = () => { setThrows((n) => n + 1); bus.fling(1 + Math.random() * 0.4, Math.random() * 0.8 - 0.4); };
  const ex = sum([{ id: "blanket", qty: 1 }], s.country);
  return (
    <>
      <div className="open-wrap"><section className="hero lawn" data-open={open || undefined}>
        <div className="hero-in wrap">
          <h1>Go outside anyway.</h1>
          <p className="lede">Blankets, bags and tees for days that can't make up their mind.</p>
          <div className="row"><button type="button" className="btn butter" onClick={throwIt}>{open ? "Throw it again" : "Throw it open"}</button><Link className="link on-grass" href="/shop/">Just show me the list</Link></div>
          <p className="hint" aria-live="polite">{open ? (throws > 1 ? "It lands a bit different every time." : "Pick anything up.") : <>&nbsp;</>}</p>
          <Why id="throw" />
        </div>
        <ul className="tags" ref={tags} aria-label="On the blanket">
          {PRODUCTS.map((p) => { const t = sum([{ id: p.id, size: p.sizes ? "M" : undefined, qty: 1 }], s.country); return <li key={p.id} data-tag={p.id}><Link href={`/p/${p.id}/`}><b>{p.title.replace("The ", "")}</b><span className="t-price">{money(t.goods, t.cur)}</span><span className="t-size">{WIDE[p.id]}</span></Link></li>; })}
        </ul>
        <p className="no3d"><Photo name="park" alt="Two friends drinking tea on the gingham blanket in light rain" eager /></p>
      </section>
      <section className="squares lawn" id="squares">
        <div className="wrap"><div className="squares-in">
          <h2>Every square is 5 cm.</h2>
          <p>So you can count how big things are. The bag is a bit over eight squares wide. The tee is eleven. That beats a photo of a coin.</p>
          <Why id="scale" />
        </div></div>
      </section>
      </div><section className="solid list-sec">
        <div className="wrap">
          <div className="list-top"><h2>Six things</h2><div className="list-to"><CountrySelect label="Prices to" /><p>{on ? <>Order now and it arrives <strong>{span(arrives(ex.c, "std"))}</strong>.</> : <>&nbsp;</>}</p></div></div>
          <List />
        </div>
      </section>
      <section className="solid pay-sec">
        <Photo name="fold" alt="Two friends laughing as the wind catches the blanket they are folding" />
        <div className="pay-in"><h2>The price is the price.</h2>
          <p>Most shops tell you about delivery at the end. Here is the whole sum for a blanket, before you've clicked anything.</p>
          <CountrySelect />
          <dl className="sum"><div><dt>The Blanket</dt><dd>{money(ex.goods, ex.cur)}</dd></div><div><dt>Delivery</dt><dd>{money(ex.ship, ex.cur)}</dd></div><div><dt>Duty</dt><dd>{ex.duty ? money(ex.duty, ex.cur) : "None"}</dd></div><div className="all"><dt>To your door</dt><dd>{money(ex.total, ex.cur)}</dd></div></dl>
          <Link className="btn green" href="/p/blanket/">See the blanket</Link>
        </div>
      </section>
      <section className="end lawn" id="end"><div className="wrap"><h2>It'll probably be fine.</h2><Link className="btn butter" href="/shop/">See the list</Link></div></section>
    </>
  );
}
