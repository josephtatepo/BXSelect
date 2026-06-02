import { Link } from "wouter";
import { Activity } from "lucide-react";

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-primary transition-colors hover:text-primary/80">
          <Activity className="h-6 w-6" />
          <span className="uppercase">BXSelect</span>
        </Link>
        <div className="ml-auto flex items-center space-x-4">
          <Link href="/" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            Roster
          </Link>
        </div>
      </div>
    </nav>
  );
}
