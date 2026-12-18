import type { Metadata } from "next";
import { NotificationSettings } from "@/components/roles/NotificationSettings";

export const metadata: Metadata = { title: "Notification settings" };

export default function Page() {
  return <NotificationSettings />;
}
