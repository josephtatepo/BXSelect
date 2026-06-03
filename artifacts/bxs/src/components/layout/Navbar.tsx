import { Link } from "wouter";
import { ShieldCheck, Users } from "lucide-react";
import logoUrl from "@/assets/bxselect-logo.png";

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <Link href="/" className="flex items-center transition-opacity hover:opacity-80" aria-label="BXSelect home">
          <img src={logoUrl} alt="BXSelect" className="h-9 w-auto" />
        </Link>
        <div className="ml-auto flex items-center space-x-6">
          <Link href="/" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
            Home
          </Link>
          <Link href="/roster" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground flex items-center gap-2">
            <Users className="h-4 w-4" />
            Roster
          </Link>
          <Link href="/admin" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Admin
          </Link>
        </div>
      </div>
    </nav>
  );
}
