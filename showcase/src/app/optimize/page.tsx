import type { Metadata } from "next";
import { OptimizerPage } from "@/components/optimizer-form";

export const metadata: Metadata = { title: "Plan a dinner" };
export default function Page() { return <OptimizerPage />; }
