import type { Metadata } from "next";
import { ReminderList } from "@/components/ReminderList";

export const metadata: Metadata = { title: "Hatırlatmalar · UstaTakip" };

export default function Page() {
  return <ReminderList />;
}
