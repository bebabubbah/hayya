import type { Metadata } from "next";
import { ReportQueue } from "@/components/admin/ReportQueue";

export const metadata: Metadata = { title: "Reports" };

export default function Page() {
  return <ReportQueue />;
}
