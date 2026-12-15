import type { Metadata } from "next";
import { CartView } from "@/components/market/CartView";

export const metadata: Metadata = { title: "Basket" };

export default function CartPage() {
  return <CartView />;
}
