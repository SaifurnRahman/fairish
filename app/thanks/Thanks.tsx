"use client";
import Link from "next/link"; import { day, later, money, country, span, useMounted, useShop, type Order } from "@/lib/shop"; import { Photo, Why } from "@/components/ui"; import { useLawn } from "@/components/useLawn";
export function calendar(o: Order) {
  const d = (x: Date) => x.toISOString().slice(0, 10).replace(/-/g, ""), a = new Date(o.from), b = later(new Date(o.to), 1);
  const t = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fairish//Demo//EN", "BEGIN:VEVENT", `UID:${o.ref}@fairish.demo`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;VALUE=DATE:${d(a)}`, `DTEND;VALUE=DATE:${d(b)}`, `SUMMARY:Fairish parcel ${o.ref}`, "DESCRIPTION:Sample order from a concept project by SaifurHub.", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const u = URL.createObjectURL(new Blob([t], { type: "text/calendar" })), l = document.createElement("a"); l.href = u; l.download = `fairish-${o.ref}.ics`; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
export default function Thanks() {
  const s = useShop(), on = useMounted(), o = on ? s.order : undefined; useLawn({ cam: "done", show: ["bag"], fold: 4 });
  const w = o ? ([new Date(o.from), new Date(o.to)] as [Date, Date]) : null, first = o?.name.trim().split(/\s+/)[0];
  return (
    <div className="split">
      <div className="stage lawn"><p className="stage-hint">Folded, strapped, ready.</p><p className="no3d"><Photo name="carry" tall alt="A man carrying the strapped blanket down a park path" eager /></p></div>
      <section className="panel"><div className="panel-in">
        {!o ? <><h1>Nothing here yet</h1><p className="lede">{on ? "Your order shows up here after you check out." : <>&nbsp;</>}</p><Link className="btn green wide" href="/shop/">See the list</Link></> : <>
          <h1>Thanks, {first}. It's yours.</h1><p className="lede">Order {o.ref}, {money(o.total, country(o.country).cur)}. It arrives <strong>{span(w!, true)}</strong>.</p><Why id="thanks" />
          <ol className="when"><li data-done><b>Today</b><span>We have your order</span></li><li><b>{day(new Date(o.leaves))}</b><span>Leaves Edinburgh</span></li><li><b>{span(w!)}</b><span>At {o.address}</span></li><li><b>{day(later(w![1], 30))}</b><span>Last day to change your mind and send it back free</span></li></ol>
          <div className="buy"><button type="button" className="btn green wide" onClick={() => calendar(o)}>Put it in my calendar</button><Link className="btn line wide" href="/order/">See or cancel this order</Link></div>
          {o.note && <p className="note">Your note goes in on a card, and there are no prices in the parcel.</p>}
          <p className="fine">In a real shop a copy would now go to {o.email}. This one is a demo, so nothing was sent and nothing was charged.</p></>}
      </div></section>
    </div>
  );
}
