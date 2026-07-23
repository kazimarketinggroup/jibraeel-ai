import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Jibraeel.ai mark — a sprout: two leaves rising from a single stem. The
 * product tends the whole journey from first touch to final payment, so the
 * mark is something that grows rather than a static glyph. Rendered in the
 * brand green; reads cleanly at 16px and scales up for hero use.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn("relative inline-flex h-8 w-8 items-center justify-center", className)}
      aria-hidden
    >
      <svg viewBox="0 0 28 28" className="h-full w-full" fill="none">
        {/* stem */}
        <path
          d="M14 25V13"
          stroke="hsl(var(--brand))"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* right leaf */}
        <path
          d="M14 14c0-5 3.2-8.4 8.5-8.9C22.9 10 19.6 14 14 14Z"
          fill="hsl(var(--brand))"
        />
        {/* left leaf, a touch smaller and lower */}
        <path
          d="M14 17c-4.2 0-7-2.8-7.5-7C11 10.4 14 12.8 14 17Z"
          fill="hsl(var(--brand))"
          opacity="0.62"
        />
      </svg>
    </span>
  );
}

export function Wordmark({
  href = "/",
  className,
  showParent = false,
}: {
  href?: string;
  className?: string;
  showParent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-xl",
        className
      )}
    >
      <Logo className="transition-transform duration-300 group-hover:scale-[1.05]" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[18px] font-semibold tracking-[-0.02em]">
          Jibraeel<span className="text-brand">.ai</span>
        </span>
        {showParent && (
          <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            by Kazi Marketing Group
          </span>
        )}
      </span>
    </Link>
  );
}
