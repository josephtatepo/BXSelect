import { useState } from "react";
import { useSearch } from "wouter";
import { useRequestLoginLink } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MailCheck, ShieldCheck, AlertTriangle } from "lucide-react";

export default function Login() {
  const search = useSearch();
  const hasError = new URLSearchParams(search).get("error") === "invalid";

  const [email, setEmail] = useState("");
  const requestLink = useRequestLoginLink();
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    requestLink.mutate(
      { data: { email } },
      { onSuccess: () => setSent(true) },
    );
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-md space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-full mb-2">
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl md:text-5xl font-display font-black uppercase tracking-tight text-foreground">
            Sign In
          </h1>
          <p className="text-muted-foreground">
            Passwordless access to the BXSelect ecosystem
          </p>
        </div>

        {hasError && !sent && (
          <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
            <span>That login link is invalid, expired, or already used. Request a new one below.</span>
          </div>
        )}

        <Card className="bg-card border-card-border shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50" />
          <CardContent className="p-6 md:p-8">
            {sent ? (
              <div className="text-center space-y-4 py-4">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                  <MailCheck className="h-8 w-8 text-primary" />
                </div>
                <h2 className="font-display text-xl uppercase tracking-tight">Check Your Inbox</h2>
                <p className="text-sm text-muted-foreground px-2">
                  If that email is valid, a secure login link is on its way. It expires in 15 minutes
                  and can only be used once.
                </p>
                <Button
                  variant="ghost"
                  className="text-xs uppercase tracking-widest"
                  onClick={() => {
                    setSent(false);
                    setEmail("");
                  }}
                >
                  Use a different email
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs uppercase tracking-widest text-muted-foreground">
                    Email Address
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-background h-12 text-lg"
                    placeholder="you@example.com"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full h-14 font-display text-lg uppercase tracking-widest shadow-lg"
                  disabled={requestLink.isPending || !email}
                >
                  {requestLink.isPending ? "Sending Link..." : "Send Magic Link"}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  No passwords. We'll email you a one-time secure link.
                </p>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
