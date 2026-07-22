import Link from "next/link";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="pointer-events-none absolute inset-0 grid-fade opacity-70" />
      <header className="relative z-10 flex items-center justify-between px-6 py-5">
        <Wordmark />
        <ThemeToggle />
      </header>
      <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-10">
        {children}
      </main>
      <footer className="relative z-10 px-6 py-6 text-center text-xs text-muted-foreground">
        By continuing you agree to our{" "}
        <Link href="#" className="underline underline-offset-2 hover:text-foreground">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="#" className="underline underline-offset-2 hover:text-foreground">
          Privacy Policy
        </Link>
        .
        <span className="mt-1 block">
          A{" "}
          <a
            href="https://www.kazimarketinggroup.co.uk/"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-foreground/80 hover:text-foreground"
          >
            Kazi Marketing Group
          </a>{" "}
          product
        </span>
      </footer>
    </div>
  );
}
