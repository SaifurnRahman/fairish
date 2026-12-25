import Link from "next/link"; import Logo from "./Logo";
export default function Footer() {
  return (
    <footer className="foot solid"><div className="wrap foot-in">
      <Logo className="foot-logo" />
      <p className="foot-line">Edinburgh, where it's probably raining.</p>
      <nav aria-label="Footer"><Link href="/shop/">The list</Link><Link href="/bag/">Your bag</Link><Link href="/order/">Your order</Link></nav>
      <p className="fine">Concept project by <a href="https://saifurhub.com">SaifurHub</a>. Fairish is not a real shop. The people, prices, stock, duties and delivery dates are samples, and no payment is ever taken.</p>
    </div></footer>
  );
}
