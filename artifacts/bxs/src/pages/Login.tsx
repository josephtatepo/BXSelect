import { useState } from "react";
import { useSearch, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useRequestLoginLink,
  useVerifyLoginCode,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MailCheck, ShieldCheck, AlertTriangle, KeyRound } from "lucide-react";

export default function Login() {
  const search = useSearch();
  const hasError = new URLSearchParams(search).get("error") === "invalid";
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [codeError, setCodeError] = useState(false);

  const requestLink = useRequestLoginLink();
  const verifyCode = useVerifyLoginCode();

  const handleRequest = (e: React.FormEvent) => {
    e.preventDefault();
    requestLink.mutate(
      { data: { email } },
      {
        onSuccess: () => {
          setSent(true);
          setCode("");
          setCodeError(false);
        },
      },
    );
  };

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setCodeError(false);
    verifyCode.mutate(
      { data: { email, code } },
      {
        onSuccess: async (user) => {
          queryClient.setQueryData(getGetCurrentUserQueryKey(), user);
          await queryClient.invalidateQueries({
            queryKey: getGetCurrentUserQueryKey(),
          });
          navigate("/dashboard");
        },
        onError: () => setCodeError(true),
      },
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
              <div className="space-y-6">
                <div className="text-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                    <MailCheck className="h-8 w-8 text-primary" />
                  </div>
                  <h2 className="font-display text-xl uppercase tracking-tight">Enter Your Code</h2>
                  <p className="text-sm text-muted-foreground px-2">
                    We emailed a 6-digit code to <span className="text-foreground font-medium">{email}</span>.
                    Type it below to sign in right here — no need to leave this browser.
                  </p>
                </div>

                {codeError && (
                  <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                    <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                    <span>That code is invalid or has expired. Check the email or request a new code.</span>
                  </div>
                )}

                <form onSubmit={handleVerify} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="code" className="text-xs uppercase tracking-widest text-muted-foreground">
                      6-Digit Code
                    </Label>
                    <Input
                      id="code"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      value={code}
                      onChange={(e) => {
                        setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                        setCodeError(false);
                      }}
                      className="bg-background h-14 text-center text-3xl font-display tracking-[0.4em]"
                      placeholder="••••••"
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full h-14 font-display text-lg uppercase tracking-widest shadow-lg"
                    disabled={verifyCode.isPending || code.length !== 6}
                  >
                    <KeyRound className="mr-2 h-5 w-5" />
                    {verifyCode.isPending ? "Verifying..." : "Verify & Sign In"}
                  </Button>
                </form>

                <p className="text-center text-xs text-muted-foreground">
                  The code expires in 15 minutes. You can also tap the link in the email to sign in on this device.
                </p>

                <div className="flex items-center justify-center gap-4 text-xs">
                  <button
                    type="button"
                    className="uppercase tracking-widest text-primary hover:underline disabled:opacity-50"
                    onClick={() => handleRequest({ preventDefault: () => {} } as React.FormEvent)}
                    disabled={requestLink.isPending}
                  >
                    {requestLink.isPending ? "Resending..." : "Resend code"}
                  </button>
                  <span className="text-muted-foreground/40">|</span>
                  <button
                    type="button"
                    className="uppercase tracking-widest text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      setSent(false);
                      setEmail("");
                      setCode("");
                      setCodeError(false);
                    }}
                  >
                    Use a different email
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRequest} className="space-y-6">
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
                  {requestLink.isPending ? "Sending Code..." : "Send Login Code"}
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  No passwords. We'll email you a one-time code and a sign-in link.
                </p>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
