import { ReactNode } from "react";
import { Navbar } from "./Navbar";

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-background text-foreground dark selection:bg-primary/30">
      <Navbar />
      <main className="container mx-auto py-8">{children}</main>
    </div>
  );
}
