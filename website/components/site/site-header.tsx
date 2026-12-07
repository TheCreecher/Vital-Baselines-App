import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-3">
          <img src="/app-icon.png" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
          <span className="font-display text-lg font-semibold tracking-tight">Vital Baselines</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm text-muted-foreground">
          <Link href="/#features" className="hidden transition-colors hover:text-foreground sm:inline">
            Features
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-foreground">
            Privacy
          </Link>
          <Link href="/support" className="transition-colors hover:text-foreground">
            Support
          </Link>
        </nav>
      </div>
    </header>
  );
}
