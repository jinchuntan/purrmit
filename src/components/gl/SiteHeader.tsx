import { Link } from "@tanstack/react-router";
import { CatMark } from "./CatMark";

export function SiteHeader({ cta = true }: { cta?: boolean }) {
  return (
    <header className="relative z-10 border-b border-border/60 bg-background/70 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2.5" aria-label="Purrmit home">
          <CatMark className="h-7 w-7 text-foreground" />
          <span className="font-serif text-xl tracking-tight text-foreground">Purrmit</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Sign in
          </Link>
          {cta ? (
            <Link
              to="/demo"
              className="rounded-full border border-foreground/15 bg-foreground/[0.03] px-4 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background"
            >
              Live demo
            </Link>
          ) : (
            <Link
              to="/"
              className="rounded-full border border-foreground/15 px-4 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground hover:text-background"
            >
              ← Home
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
