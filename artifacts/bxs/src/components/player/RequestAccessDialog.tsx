import { useState } from "react";
import { useLocation } from "wouter";
import {
  useGetCurrentUser,
  useSubmitAccessRequest,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, ShieldCheck } from "lucide-react";

const ROLES = [
  { value: "coach", label: "Coach" },
  { value: "trainer", label: "Trainer" },
  { value: "agent", label: "Agent / Scout" },
] as const;

type Role = (typeof ROLES)[number]["value"];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playerId: number;
  playerAlias: string;
}

export function RequestAccessDialog({ open, onOpenChange, playerId, playerAlias }: Props) {
  const [, navigate] = useLocation();
  const { data: user, isLoading: userLoading } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });

  const [role, setRole] = useState<Role>("coach");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const submit = useSubmitAccessRequest();

  if (!userLoading && !user) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-card border-card-border max-w-sm">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50 rounded-t-lg" />
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <ShieldCheck className="h-6 w-6 text-primary" />
              <DialogTitle className="font-display uppercase tracking-tight">Scout Access</DialogTitle>
            </div>
            <DialogDescription>
              Sign in first, then you can request scout access to view the full profile.
            </DialogDescription>
          </DialogHeader>
          <Button
            className="w-full font-display uppercase tracking-widest"
            onClick={() => {
              onOpenChange(false);
              navigate("/login");
            }}
          >
            Sign In
          </Button>
        </DialogContent>
      </Dialog>
    );
  }

  if (submitted) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="bg-card border-card-border max-w-sm">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50 rounded-t-lg" />
          <div className="flex flex-col items-center text-center gap-4 py-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-primary" />
            </div>
            <div className="space-y-1">
              <p className="font-display text-base font-bold uppercase tracking-wider text-foreground">
                Request Submitted
              </p>
              <p className="text-sm text-muted-foreground">
                Your request to view <span className="text-foreground font-medium">{playerAlias}</span>'s full profile has been sent. The admin and the player's family will be notified.
              </p>
            </div>
            <Button
              variant="outline"
              className="font-display uppercase tracking-widest text-xs"
              onClick={() => {
                onOpenChange(false);
                setSubmitted(false);
              }}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit.mutate(
      { id: playerId, data: { role, message: message.trim() || undefined } },
      {
        onSuccess: () => setSubmitted(true),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-card-border max-w-md">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50 rounded-t-lg" />
        <DialogHeader>
          <div className="flex items-center gap-3 mb-1">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <DialogTitle className="font-display uppercase tracking-tight">Request Scout Access</DialogTitle>
          </div>
          <DialogDescription>
            Request access to view <span className="text-foreground font-medium">{playerAlias}</span>'s full skill matrix and film room. The admin and the player's family will review your request.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-2">
          <div className="space-y-2">
            <Label className="text-xs uppercase tracking-widest text-muted-foreground">
              Your role
            </Label>
            <div className="grid grid-cols-3 gap-2">
              {ROLES.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  className={`rounded-lg border px-3 py-2.5 text-xs font-bold uppercase tracking-widest transition-colors ${
                    role === r.value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sar-message" className="text-xs uppercase tracking-widest text-muted-foreground">
              Message <span className="text-muted-foreground/50 normal-case tracking-normal font-normal">(optional)</span>
            </Label>
            <Textarea
              id="sar-message"
              placeholder="Briefly explain your interest in this prospect…"
              value={message}
              onChange={(e) => setMessage(e.target.value.slice(0, 500))}
              rows={3}
              className="bg-background resize-none"
            />
            <p className="text-right text-[10px] text-muted-foreground/60">{message.length}/500</p>
          </div>

          {submit.error && (
            <p className="text-xs text-destructive">
              {(submit.error as { message?: string })?.message ?? "Something went wrong. Please try again."}
            </p>
          )}

          <Button
            type="submit"
            className="w-full font-display uppercase tracking-widest"
            disabled={submit.isPending}
          >
            {submit.isPending ? "Submitting…" : "Submit Request"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
