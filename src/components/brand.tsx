import Link from "next/link";
import Image from "next/image";
import logoMark from "../../public/jibaraeel.ai.png";
import favicon from "../../public/favIcon.png";
import { cn } from "@/lib/utils";

/**
 * Jibraeel.ai mark — the favicon art (the green sprout). This is the single
 * icon-only mark used everywhere a compact logo is needed (collapsed sidebar,
 * auth screens, admin chrome), so all of those stay in step with the favicon.
 */
export function Logo({ className }: { className?: string }) {
  return (
    <Image
      src={favicon}
      alt="Jibraeel.ai"
      priority
      className={cn("h-8 w-8 object-contain dark:brightness-150 dark:contrast-125", className)}
    />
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
      aria-label="Jibraeel.ai home"
      className={cn(
        "group inline-flex flex-col items-start gap-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-xl",
        className
      )}
    >
      {/* The real logo art — green leaf mark + wordmark. 531×120 native. */}
      <Image
        src={logoMark}
        alt="Jibraeel.ai"
        priority
        // The art has dark-green text baked in; lift it a touch in dark mode
        // so the wordmark stays legible on a dark surface.
        className="h-7 w-auto transition-transform duration-300 group-hover:scale-[1.03] dark:brightness-150 dark:contrast-125"
      />
      {showParent && (
        <span className="text-[10px] font-medium uppercase leading-none tracking-[0.14em] text-muted-foreground">
          by Kazi Marketing Group
        </span>
      )}
    </Link>
  );
}
