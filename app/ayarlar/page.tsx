import type { Metadata } from "next";
import { Settings } from "@/components/Settings";

export const metadata: Metadata = { title: "Ayarlar · UstaTakip" };

export default function Page() {
  return <Settings />;
}
