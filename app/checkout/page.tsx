import type { Metadata } from "next"; import Checkout from "./Checkout"; export const metadata: Metadata = { title: "Check out" }; export default function Page() { return <Checkout />; }
