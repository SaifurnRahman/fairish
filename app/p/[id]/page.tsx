import type { Metadata } from "next"; import Product from "./Product";
const T: Record<string, string> = { blanket: "The Blanket", bag: "The Carry Bag", tee: "The Heavy Tee", flask: "The Flask", mug: "The Mug", plates: "The Plates" };
export const dynamicParams = false; export const generateStaticParams = () => Object.keys(T).map((id) => ({ id }));
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { return { title: T[(await params).id] }; }
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <Product id={(await params).id} />; }
