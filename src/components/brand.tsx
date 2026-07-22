import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * DealFlow mark — an ascending bar sequence with a flow arc running through
 * it: deals moving up the pipeline. Reads cleanly at 16px and scales up for
 * hero/marketing use.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-[11px] bg-foreground text-background",
        className
      )}
      aria-hidden
    >
      {/* subtle top sheen, very Apple */}
      <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/[0.18] to-transparent" />
      <svg viewBox="0 0 28 28" className="relative h-[19px] w-[19px]" fill="none">
        {/* ascending bars */}
        <rect x="4" y="16" width="3.4" height="8" rx="1.7" fill="currentColor" opacity="0.5" />
        <rect x="10.3" y="12" width="3.4" height="12" rx="1.7" fill="currentColor" opacity="0.72" />
        <rect x="16.6" y="7" width="3.4" height="17" rx="1.7" fill="currentColor" />
        {/* flow arc sweeping up and to the right */}
        <path
          d="M4.6 12.2c3.4-4.6 7.2-6.4 12.4-7.3"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M14.2 3.6l3.4 1.1-1 3.4"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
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
        "group flex items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-xl",
        className
      )}
    >
      <Logo className="transition-transform duration-300 group-hover:scale-[1.04]" />
      <span className="flex flex-col leading-none">
        <span className="font-display text-[17px] font-semibold tracking-[-0.02em]">
          Deal<span className="text-muted-foreground">Flow</span>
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
