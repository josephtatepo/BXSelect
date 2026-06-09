import { useState } from "react";
import {
  useListAccessRequests,
  useReviewAccessRequest,
  getListAccessRequestsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Inbox, ShieldCheck } from "lucide-react";

type TabStatus = "pending" | "approved" | "denied";

const STATUS_COLORS: Record<TabStatus, string> = {
  pending: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  approved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  denied: "bg-destructive/15 text-destructive border-destructive/30",
};

export default function AdminAccessRequests() {
  const [tab, setTab] = useState<TabStatus>("pending");
  const queryClient = useQueryClient();

  const { data: requests, isLoading } = useListAccessRequests(
    { status: tab },
    { query: { queryKey: getListAccessRequestsQueryKey({ status: tab }) } },
  );

  const review = useReviewAccessRequest();

  function handleReview(requestId: number, status: "approved" | "denied") {
    review.mutate(
      { requestId, data: { status } },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: getListAccessRequestsQueryKey({ status: "pending" }) });
          void queryClient.invalidateQueries({ queryKey: getListAccessRequestsQueryKey({ status: "approved" }) });
          void queryClient.invalidateQueries({ queryKey: getListAccessRequestsQueryKey({ status: "denied" }) });
        },
      },
    );
  }

  const tabs: TabStatus[] = ["pending", "approved", "denied"];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-primary" />
          <h1 className="text-4xl font-display font-bold uppercase tracking-tight text-foreground">
            Scout Access Requests
          </h1>
        </div>
        <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider">
          Review and approve or deny scout access requests
        </p>
      </div>

      <div className="flex gap-1 border-b border-border">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-xs font-bold uppercase tracking-widest border-b-2 transition-colors -mb-px ${
              tab === t
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : !requests || requests.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground gap-4">
          <Inbox className="h-12 w-12 opacity-20" />
          <p className="font-display uppercase tracking-wider text-sm">No {tab} requests</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <Card key={req.id} className="bg-card border-card-border">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <CardTitle className="font-display text-lg uppercase tracking-tight">
                      {req.playerAlias}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">{req.requesterEmail}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-full border ${STATUS_COLORS[req.status as TabStatus]}`}>
                      {req.status}
                    </span>
                    <Badge variant="outline" className="text-xs font-bold uppercase tracking-wider border-primary/30 text-primary">
                      {req.role}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {req.message && (
                  <p className="text-sm text-muted-foreground italic border-l-2 border-border pl-3">
                    {req.message}
                  </p>
                )}
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground/60">
                    {new Date(req.createdAt).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  {req.status === "pending" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-destructive/30 text-destructive hover:bg-destructive/10 font-bold uppercase tracking-widest text-xs"
                        disabled={review.isPending}
                        onClick={() => handleReview(req.id, "denied")}
                      >
                        <XCircle className="h-3.5 w-3.5 mr-1" />
                        Deny
                      </Button>
                      <Button
                        size="sm"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold uppercase tracking-widest text-xs"
                        disabled={review.isPending}
                        onClick={() => handleReview(req.id, "approved")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                        Approve
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
