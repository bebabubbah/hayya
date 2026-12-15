import type { Metadata } from "next";
import { ShareForm } from "@/components/sharing/ShareForm";

export const metadata: Metadata = { title: "Share with your community" };

export default function SharePage() {
  return <ShareForm />;
}
