"use client";
import Link from "next/link"; import { useRouter } from "next/navigation"; import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { arrives, COUNTRIES, country, day, leaves, money, product, set, shareHash, span, sum, useMounted, useShop, type Shop, type Speed } from "@/lib/shop";
import { Copy, Photo, Why } from "@/components/ui"; import { useLawn } from "@/components/useLawn";

const NAMES = ["Where it's going", "How fast", "For you, or a gift", "Pay"];
type Field = "email" | "name" | "line1" | "city" | "post";
const ASK: [Field, string, string, string][] = [["email", "Email", "email", "Add an email with an @ in it, like ada@example.com."], ["name", "Full name", "name", "Add the name for the parcel."], ["line1", "Address", "street-address", "Add the street and number."], ["city", "Town or city", "address-level2", "Add the town or city."], ["post", "Postcode", "postal-code", "Add the postcode. If you don't have one, type a dash."]];
export default function Checkout() {
  const s = useShop(), on = useMounted(), router = useRouter(), [step, setStep] = useState(1), [err, setErr] = useState<Partial<Record<Field, string>>>({}), [state, setState] = useState<"" | "busy" | "no">(""), [bank, setBank] = useState<"yes" | "no">("yes"), head = useRef<HTMLHeadingElement>(null), first = useRef(true), done = useRef(false);
  const kept = useRef(s.bag); if (!done.current) kept.current = s.bag; const t = sum(kept.current, s.country, s.speed), c = country(s.country), paid = done.current;
  useLawn({ cam: "fold" + (paid ? 4 : step - 1), show: "none", fold: paid ? 4 : step - 1 });
  useEffect(() => { if (first.current) { first.current = false; return; } head.current?.focus(); head.current?.scrollIntoView({ block: "nearest" }); }, [step]);
  const good = (k: Field, v: string) => (k === "email" ? /^\S+@\S+\.\S+$/.test(v) : v.trim().length > 0);
  const address = (e: FormEvent) => { e.preventDefault(); const bad: typeof err = {}; for (const [k, , , m] of ASK) if (!good(k, s[k])) bad[k] = m; setErr(bad); const f = ASK.find(([k]) => bad[k]); if (f) document.getElementById("f-" + f[0])?.focus(); else setStep(2); };
  const pay = (e: FormEvent) => { e.preventDefault(); if (state === "busy" || done.current) return; setState("busy"); setTimeout(() => {
    if (bank === "no") { setState("no"); setTimeout(() => document.getElementById("declined")?.focus(), 30); return; }
    const w = arrives(c, s.speed), l = leaves(); done.current = true; let r = ""; const A = "ACDEFGHJKLMNPQRTUVWXY3479"; for (let i = 0; i < 5; i++) r += A[Math.floor(Math.random() * A.length)];
    set({ order: { ref: "FA-" + r, at: new Date().toISOString(), lines: s.bag, country: s.country, speed: s.speed, total: t.total, note: s.gift ? s.note : undefined, name: s.name, email: s.email, address: [s.line1, s.city, s.post === "-" ? "" : s.post, c.name].filter(Boolean).join(", "), status: "packing", from: w[0].toISOString(), to: w[1].toISOString(), leaves: l.day.toISOString() }, bag: [] }); setState(""); setTimeout(() => { set({ note: "", gift: false }); router.push("/thanks/"); }, 1150);
  }, 1300); };
  if (on && !s.bag.length && !paid) return <div className="split"><div className="stage lawn" /><section className="panel"><div className="panel-in"><h1>Check out</h1><p className="lede">There's nothing in your bag to pay for yet.</p><Link className="btn green wide" href="/shop/">See the list</Link></div></section></div>;
  const box = (n: number, sum: ReactNode, body: ReactNode) => (
    <section className="step" data-state={step === n ? "now" : step > n ? "done" : "next"} aria-current={step === n ? "step" : undefined}>
      <h2 ref={step === n ? head : undefined} tabIndex={-1}><span className="step-n">{n}</span>{NAMES[n - 1]}{step > n && !paid && <button type="button" className="link" onClick={() => { setStep(n); setState(""); }} aria-label={`Change: ${NAMES[n - 1]}`}>Change</button>}</h2>
      {step > n ? <p className="step-sum">{sum}</p> : step === n ? body : null}
    </section>);
  const rate = (sp: Speed) => (sp === "std" ? c.ship : c.fast);
  return (
    <div className="split">
      <div className="stage lawn"><p className="stage-hint">{paid ? "Strapped and ready." : step === 1 ? "Four folds and it's yours." : `${step - 1} of 4 folds done.`}</p><p className="no3d"><Photo name="fold" alt="Two friends folding the blanket" eager /></p></div>
      <section className="panel"><div className="panel-in">
        <h1>Check out</h1><div className="strip" role="img" aria-label={`Step ${step} of 4`}><i style={{ width: ["100%", "50%", "25%", "12.5%"][step - 1] }} /></div><Why id="fold" />
        {box(1, <>{s.name}, {s.line1}, {s.city}, {s.post !== "-" && s.post + ", "}{c.name}</>, <form onSubmit={address} noValidate className="form">
          {ASK.slice(0, 3).map((a) => <Input key={a[0]} a={a} s={s} err={err} clear={(k) => setErr((x) => ({ ...x, [k]: undefined }))} />)}
          <div className="two">{ASK.slice(3).map((a) => <Input key={a[0]} a={a} s={s} err={err} clear={(k) => setErr((x) => ({ ...x, [k]: undefined }))} />)}</div>
          <label className="field">Country<select value={on ? s.country : "GB"} onChange={(e) => set({ country: e.target.value, chosen: true })} autoComplete="country">{COUNTRIES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
          <button className="btn green wide">Next: how fast</button><p className="fine">Your email is only for this order. There's no newsletter box to untick.</p></form>)}
        {box(2, on ? <>{s.speed === "std" ? "Standard" : "Express"}, arrives {span(arrives(c, s.speed))}</> : null, <form onSubmit={(e) => { e.preventDefault(); setStep(3); }} className="form"><fieldset><legend className="sr">Delivery</legend>{(["std", "exp"] as const).map((sp) => <label key={sp} className="radio"><input type="radio" name="speed" checked={s.speed === sp} onChange={() => set({ speed: sp })} /><span><b>{on ? span(arrives(c, sp)) : ""}</b>{sp === "std" ? "Standard" : "Express"}</span><span>{money(rate(sp), c.cur)}</span></label>)}</fieldset><p className="fine">{on ? `Leaves Edinburgh ${leaves().today ? "today" : "on " + day(leaves().day, true)}.` : ""}</p><button className="btn green wide">Next: for you, or a gift</button></form>)}
        {box(3, s.gift ? <>A gift{s.note ? `: "${s.note}"` : ", no note"}</> : "For you", <form onSubmit={(e) => { e.preventDefault(); setStep(4); }} className="form"><fieldset><legend className="sr">Who is it for?</legend><label className="radio"><input type="radio" name="gift" checked={!s.gift} onChange={() => set({ gift: false })} /><span><b>It's for me</b></span></label><label className="radio"><input type="radio" name="gift" checked={s.gift} onChange={() => set({ gift: true })} /><span><b>It's a gift</b>No prices in the parcel, and a note if you like. Free.</span></label></fieldset>
          {s.gift && <label className="field">Note<textarea rows={3} maxLength={140} value={s.note} onChange={(e) => set({ note: e.target.value })} /><span className="fine">{140 - s.note.length} letters left</span></label>}<button className="btn green wide">Next: pay</button></form>)}
        {box(4, "Paid", <form onSubmit={pay} className="form">
          {state === "no" && <div className="declined" id="declined" tabIndex={-1} role="alert"><h3>Your bank said no</h3><p>You haven't been charged. This is usually the bank being careful, and your address and bag are still here.</p><ul><li>Try once more, or use another card</li><li>Check your bank's app for a message asking if it's you</li><li><Copy text={() => location.origin + location.pathname.replace(/checkout\/?$/, "bag/") + shareHash(s.bag)}>Copy a link to this bag</Copy> and come back later</li></ul><Why id="failed" /></div>}
          <ul className="mini">{kept.current.map((l) => <li key={l.id + l.size}><span>{l.qty > 1 ? l.qty + " × " : ""}{product(l.id).title}{l.size ? `, ${l.size}` : ""}</span><span>{money(product(l.id).price[t.cur] * l.qty, t.cur)}</span></li>)}<li><span>Delivery</span><span>{money(t.ship, t.cur)}</span></li><li><span>Duty</span><span>{t.duty ? money(t.duty, t.cur) : "None"}</span></li><li className="all"><span>Total</span><span>{money(t.total, t.cur)}</span></li></ul>
          <div className="card"><p><b>Test card</b><span>4242 4242 4242 4242</span></p><p className="fine">This is a demo shop. The card is locked, so nobody can type a real one.</p></div>
          <fieldset className="bank"><legend>What should the bank say?</legend><label><input type="radio" name="bank" checked={bank === "yes"} onChange={() => setBank("yes")} />Yes</label><label><input type="radio" name="bank" checked={bank === "no"} onChange={() => { setBank("no"); }} />No, to see what happens</label></fieldset>
          <button className="btn green wide" aria-disabled={state === "busy" || paid}>{state === "busy" ? "Asking the bank…" : `${paid ? "Paid" : "Pay"} ${money(t.total, t.cur)}`}</button></form>)}
        {!paid && <p className="foot-sum"><span>{on ? <>Arrives <strong>{span(arrives(c, s.speed))}</strong></> : <>&nbsp;</>}</span><strong>{money(t.total, t.cur)}</strong></p>}
      </div></section>
    </div>
  );
}
function Input({ a: [k, label, auto], s, err, clear }: { a: [Field, string, string, string]; s: Shop; err: Partial<Record<Field, string>>; clear: (k: Field) => void }) {
  return <label className="field" data-bad={err[k] ? true : undefined}>{label}<input id={"f-" + k} type={k === "email" ? "email" : "text"} inputMode={k === "email" ? "email" : undefined} autoComplete={auto} value={s[k]} onChange={(e) => { set({ [k]: e.target.value }); if (err[k]) clear(k); }} aria-invalid={!!err[k]} aria-describedby={err[k] ? "e-" + k : undefined} />{err[k] && <span className="bad" id={"e-" + k}>{err[k]}</span>}</label>;
}
