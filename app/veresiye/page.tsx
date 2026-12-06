import type { Metadata } from "next";
import { DebtList } from "@/components/DebtList";

export const metadata: Metadata = { title: "Veresiye · UstaTakip" };

export default function Page() {
  return <DebtList />;
}
