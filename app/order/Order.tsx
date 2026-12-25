"use client";
import Link from "next/link"; import { useEffect, useRef, useState } from "react"; import { country, day, isEU, later, money, product, set, span, useMounted, useShop } from "@/lib/shop"; import { Photo, Why } from "@/components/ui"; import { useLawn } from "@/components/useLawn"; import { calendar } from "../thanks/Thanks";
export default function OrderPage() {
  const s = useShop(), on = useMounted(), o = on ? s.order : undefined, off = o?.status === "cancelled", [ask, setAsk] = useState(false), box = useRef<HTMLDivElement>(null); useLawn({ cam: off ? "fold0" : "done", show: off || !o ? "none" : ["bag"], fold: o && !off ? 4 : 0 });
  useEffect(() => { if (ask) box.current?.focus(); }, [ask]);
  const cur = o ? country(o.country).cur : "GBP", eu = o ? isEU(o.country) : false, w = o ? ([new Date(o.from), new Date(o.to)] as [Date, Date]) : null;
  return (
    <div className="split">
      <div className="stage lawn"><p className="stage-hint">{off ? "Unfolded again. No hard feelings." : o ? "Waiting for the van." : ""}</p><p className="no3d"><Photo name="carry" tall alt="A man carrying the strapped blanket down a park path" eager /></p></div>
      <section className="panel"><div className="panel-in">
        {!o ? <><h1>No order yet</h1><p className="lede">{on ? "When you've bought something it lives here. No login." : <>&nbsp;</>}</p><Link className="btn green wide" href="/shop/">See the list</Link></> : <>
          <h1>{off ? "Cancelled" : `Order ${o.ref}`}</h1>
          <p className="lede" role="status">{off ? <>{o.ref} is off. {money(o.total, cur)} goes back to your card by <strong>{day(later(new Date(), 7), true)}</strong>.</> : <>Being packed. It leaves on <strong>{day(new Date(o.leaves), true)}</strong> and arrives <strong>{span(w!)}</strong>.</>}</p>
          <ul className="mini">{o.lines.map((l) => <li key={l.id + l.size}><span>{l.qty > 1 ? l.qty + " × " : ""}{product(l.id).title}{l.size ? `, ${l.size}` : ""}</span><span>{money(product(l.id).price[cur] * l.qty, cur)}</span></li>)}<li className="all"><span>{off ? "Going back to you" : "Paid, with delivery and duty"}</span><span>{money(o.total, cur)}</span></li></ul>
          {!off && <><p className="to"><b>Going to</b>{o.name}, {o.address}</p><button type="button" className="link" onClick={() => calendar(o)}>Put the delivery in my calendar</button>
            <div className="cancel">{!ask ? <button type="button" className="btn line wide" onClick={() => setAsk(true)}>{eu ? "Withdraw from contract" : "Cancel this order"}</button> : <div className="declined" ref={box} tabIndex={-1}><h3>{eu ? `Withdraw from order ${o.ref}?` : `Cancel ${o.ref}?`}</h3><p>You get all of {money(o.total, cur)} back, delivery included. You don't have to say why.</p><div className="buy"><button type="button" className="btn beet wide" onClick={() => { set({ order: { ...o, status: "cancelled" } }); setAsk(false); }}>{eu ? "Confirm withdrawal" : "Yes, cancel it"}</button><button type="button" className="btn line wide" onClick={() => setAsk(false)}>Keep my order</button></div></div>}<Why id="cancel" /></div></>}
          {off && <div className="buy"><button type="button" className="btn green wide" onClick={() => set({ bag: o.lines, order: undefined })}>Put it all back in the bag</button><Link className="btn line wide" href="/shop/">See the list</Link></div>}
          <p className="fine">Demo order. It is saved in this browser only.</p></>}
      </div></section>
    </div>
  );
}
