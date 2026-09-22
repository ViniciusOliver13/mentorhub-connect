import { cn } from "@/lib/utils";

export function BrandLogo({ className }: { className?: string }) {
  return (
    <img
      src="/academihub-logo.png"
      alt=""
      aria-hidden="true"
      className={cn("size-9 shrink-0 object-contain", className)}
    />
  );
}
