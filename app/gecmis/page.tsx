import type { Metadata } from "next";
import { VehicleList } from "@/components/VehicleList";

export const metadata: Metadata = { title: "Araçlar · UstaTakip" };

export default function Page() {
  return <VehicleList />;
}
