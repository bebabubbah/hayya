import type { Metadata } from "next";
import { AuditHistory } from "@/components/admin/ReportQueue";

export const metadata: Metadata = { title: "Moderation history" };

export default function Page() {
  return <AuditHistory />;
}
