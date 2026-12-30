import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Button styles for links. `cn` resolves the clash between the base and variant borders. */
export const linkButton = (variant: "default" | "outline", className: string) => cn(buttonVariants({ variant }), className);
