"use client";

import { useRouter } from "next/navigation";
import { ShimmerButton } from "@/components/ui/shimmer-button";

export function StartButton() {
  const router = useRouter();
  return (
    <ShimmerButton type="button" borderRadius="10px" background="#0f766e" className="h-12 px-6 text-base font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none" onClick={() => router.push("/optimize/")}>
      Try the optimizer
    </ShimmerButton>
  );
}
