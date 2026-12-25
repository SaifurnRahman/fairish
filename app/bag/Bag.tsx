"use client";
import Link from "next/link"; import { useEffect, useState } from "react";
import { money, product, readShare, set, setQty, shareHash, sum, useMounted, useShop, type Line } from "@/lib/shop";
import { Copy, Photo, ToYourDoor, Why } from "@/components/ui"; import { useLawn } from "@/components/useLawn";
export default function Bag() {
  const s = useShop(), on = useMounted(), bag = on ? s.bag : [], t = sum(bag, s.country), inBag = bag.filter((l) => product(l.id).litres > 0), [note, setNote] = useState("");
  useEffect(() => { const read = () => { const b = readShare(location.hash); if (b) { set({ bag: b }); setNote("This bag came from a link. Change anything you like."); history.replaceState(null, "", location.pathname + location.search); } }; read(); addEventListener("hashchange", read); return () => removeEventListener("hashchange", read); }, []);
  useLawn({ cam: "pack", show: ["bag"], cut: inBag.length > 0, pack: inBag });
  const pct = Math.round(t.full * 100), own = bag.some((l) => l.id === "bag"), rug = bag.some((l) => l.id === "blanket");
  return (
    <div className="split">
      <div className="stage lawn"><p className="stage-hint">{inBag.length ? "Looking through the side. Drag to turn it." : "Empty, for now."}</p><p className="no3d"><Photo name="bag" tall alt="A woman carrying the beetroot canvas bag" eager /></p></div>
      <section className="panel"><div className="panel-in">
        <h1>Your bag</h1>
        {note && <p className="note" role="status">{note}</p>}
        {!bag.length ? <><p className="lede">{on ? "Nothing in it yet. It holds 24 litres, so take your time." : <>&nbsp;</>}</p><Link className="btn green wide" href="/shop/">See the list</Link></> : <>
          <ul className="lines">{bag.map((l) => <Row key={l.id + (l.size ?? "")} l={l} cur={t.cur} />)}</ul>
          <div className="full"><p><strong>{inBag.length ? (pct > 100 ? "That's a second bag" : `The bag is ${pct}% full`) : "Nothing inside it yet"}</strong><span>{t.kg.toFixed(1)} kg to carry</span></p><div className="meter" role="img" aria-label={`${Math.min(100, pct)} percent full`}><i style={{ width: Math.min(100, pct) + "%" }} /></div>
            <p className="fine">{rug ? "The blanket has its own strap, so it isn't in the count. " : ""}{own || !inBag.length ? "" : <>Shown in <Link href="/p/bag/">the Carry Bag</Link> so you can judge the size. It isn't in your order.</>}</p></div><Why id="bag" />
          <ToYourDoor lines={bag} big />
          <Link className="btn green wide" href="/checkout/">Check out</Link>
          <p className="after">No account needed.</p>
          <Copy text={() => location.origin + location.pathname + shareHash(bag)}>Copy a link to this bag</Copy><Why id="save" /></>}
      </div></section>
    </div>
  );
}
function Row({ l, cur }: { l: Line; cur: ReturnType<typeof sum>["cur"] }) {
  const p = product(l.id), n = p.title.replace("The ", "");
  return <li><Link href={`/p/${l.id}/`}><b>{p.title}</b>{l.size && <span>Size {l.size}</span>}</Link><span className="qty"><button type="button" onClick={() => setQty(l, l.qty - 1)} aria-label={l.qty > 1 ? `One ${n} fewer` : `Take out ${n}`}>{l.qty > 1 ? "−" : "×"}</button><output aria-label={`${n}, how many`}>{l.qty}</output><button type="button" onClick={() => setQty(l, l.qty + 1)} aria-label={`One ${n} more`} disabled={l.qty > 8}>+</button></span><span className="line-p">{money(p.price[cur] * l.qty, cur)}</span></li>;
}
