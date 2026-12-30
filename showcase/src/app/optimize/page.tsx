import type { Metadata } from "next";
import { OptimizerPage } from "@/components/optimizer-form";

export const metadata: Metadata = { title: "Optimize" };
export default function Page() { return <OptimizerPage />; }
