"use client";
import { List } from "@/components/List"; import { CountrySelect } from "@/components/ui"; import { arrives, country, span, useMounted, useShop } from "@/lib/shop";
export default function Shop() { const s = useShop(), on = useMounted(); return <section className="solid list-sec page"><div className="wrap"><div className="list-top"><h1>The list</h1><div className="list-to"><CountrySelect label="Prices to" /><p>{on ? <>Order now and it arrives <strong>{span(arrives(country(s.country), "std"))}</strong>.</> : <>&nbsp;</>}</p></div></div><List /></div></section>; }
