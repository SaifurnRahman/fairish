"use client";
import Link from "next/link"; import { money, PRODUCTS, sum, useShop } from "@/lib/shop"; import { Photo } from "./ui";
const PIC: Record<string, [string, boolean]> = { blanket: ["carry", true], bag: ["bag", true], tee: ["tee-him", true], flask: ["flask", false], mug: ["park", false], plates: ["plates", false] };
export function List() {
  const s = useShop();
  return <ul className="list">{PRODUCTS.map((p) => { const t = sum([{ id: p.id, qty: 1 }], s.country); return (
    <li key={p.id} data-id={p.id}><Link href={`/p/${p.id}/`}><span className="pic"><Photo name={PIC[p.id][0]} tall={PIC[p.id][1]} alt="" /></span><span className="cap"><b>{p.title}</b><span>{money(t.goods, t.cur)}</span></span><span className="cap2"><span>{p.line}</span><span>{money(t.total, t.cur)} to your door</span></span></Link></li>); })}</ul>;
}
