import type { Metadata } from "next";
import { ResultsPage } from "@/components/results";

export const metadata: Metadata = { title: "Results" };
export default function Page() { return <ResultsPage />; }
