import { Link } from "@tanstack/react-router";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <span className="bg-brand grid size-9 shrink-0 place-items-center rounded-xl font-display text-sm font-bold text-primary-foreground shadow-glow">
            HK
          </span>
          <span className="truncate font-display text-base font-semibold tracking-tight">
            HK Khan Studio
          </span>
        </Link>
        <nav className="flex shrink-0 items-center gap-1 text-sm">
          <Link
            to="/"
            activeOptions={{ exact: true }}
            className="rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:text-foreground"
          >
            Models
          </Link>
          <Link
            to="/editor"
            className="rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-secondary data-[status=active]:text-foreground"
          >
            Editor
          </Link>
        </nav>
      </div>
    </header>
  );
}
