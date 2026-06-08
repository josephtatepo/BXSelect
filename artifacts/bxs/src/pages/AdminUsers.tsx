import {
  useListAdminUsers,
  useUpdateAdminUser,
  useListAdminAuditLog,
  getListAdminUsersQueryKey,
  getListAdminAuditLogQueryKey,
  MemberRole,
  type AdminUser,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ShieldCheck, ShieldPlus, ShieldMinus, Crown, History } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

const ROLE_LABELS: Record<MemberRole, string> = {
  parent: "Player / Parent",
  coach: "Coach",
  trainer: "Trainer",
  agent: "Agent / Scout",
};

const AUDIT_ACTION_LABELS: Record<string, string> = {
  grant_admin: "Granted admin",
  revoke_admin: "Revoked admin",
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminUsers() {
  const { data: users, isLoading, error } = useListAdminUsers();
  const {
    data: auditLog,
    isLoading: auditLoading,
    error: auditError,
  } = useListAdminAuditLog();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateUser = useUpdateAdminUser();

  const handleToggle = (id: number, nextIsAdmin: boolean) => {
    updateUser.mutate(
      { id, data: { isAdmin: nextIsAdmin } },
      {
        onSuccess: () => {
          toast({
            title: nextIsAdmin ? "Admin access granted" : "Admin access revoked",
          });
          queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListAdminAuditLogQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to update user", variant: "destructive" });
        },
      },
    );
  };

  const handleRoleChange = (id: number, role: MemberRole) => {
    updateUser.mutate(
      { id, data: { role } },
      {
        onSuccess: () => {
          toast({ title: "Member tier updated" });
          queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to update tier", variant: "destructive" });
        },
      },
    );
  };

  const accessBadge = (user: AdminUser) =>
    user.isSuperAdmin ? (
      <Badge variant="outline" className="uppercase text-[10px] text-primary border-primary/30 gap-1">
        <Crown className="h-3 w-3" /> Super Admin
      </Badge>
    ) : user.isAdmin ? (
      <Badge variant="outline" className="uppercase text-[10px] text-green-500 border-green-500/30">
        Admin
      </Badge>
    ) : (
      <Badge variant="secondary" className="uppercase text-[10px]">Member</Badge>
    );

  const tierControl = (user: AdminUser) =>
    user.isAdmin ? (
      <span className="text-xs text-muted-foreground">—</span>
    ) : (
      <Select
        value={user.role}
        onValueChange={(v) => handleRoleChange(user.id, v as MemberRole)}
        disabled={updateUser.isPending}
      >
        <SelectTrigger className="h-8 w-[150px] text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.keys(ROLE_LABELS) as MemberRole[]).map((r) => (
            <SelectItem key={r} value={r}>
              {ROLE_LABELS[r]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );

  const actionControl = (user: AdminUser) =>
    user.isSuperAdmin ? (
      <span className="text-xs text-muted-foreground uppercase tracking-widest">Locked</span>
    ) : user.isAdmin ? (
      <Button
        variant="outline"
        size="sm"
        disabled={updateUser.isPending}
        onClick={() => handleToggle(user.id, false)}
        className="font-display uppercase tracking-widest text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <ShieldMinus className="mr-2 h-4 w-4" /> Revoke
      </Button>
    ) : (
      <Button
        variant="outline"
        size="sm"
        disabled={updateUser.isPending}
        onClick={() => handleToggle(user.id, true)}
        className="font-display uppercase tracking-widest text-xs"
      >
        <ShieldPlus className="mr-2 h-4 w-4" /> Make Admin
      </Button>
    );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-primary" />
          <h1 className="text-4xl font-display font-bold uppercase tracking-tight text-foreground">Manage Admins</h1>
        </div>
        <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider">Promote or revoke admin access</p>
      </div>

      <Card className="bg-card border-card-border overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/20">
          <CardTitle className="font-display uppercase tracking-tight text-xl">All Users</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : error || !users ? (
            <div className="text-center py-16 text-destructive font-display">
              Failed to load users.
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">No users found.</div>
          ) : (
            <>
              {/* Mobile: stacked cards */}
              <div className="divide-y divide-border md:hidden">
                {users.map((user) => (
                  <div key={user.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <span className="font-medium text-sm break-all">{user.email}</span>
                      <div className="shrink-0">{accessBadge(user)}</div>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      {tierControl(user)}
                      {actionControl(user)}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop: table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="font-display uppercase tracking-widest text-xs">Email</TableHead>
                      <TableHead className="w-[160px] font-display uppercase tracking-widest text-xs">Access</TableHead>
                      <TableHead className="w-[180px] font-display uppercase tracking-widest text-xs">Member Tier</TableHead>
                      <TableHead className="w-[180px] text-right font-display uppercase tracking-widest text-xs">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id} className="hover:bg-muted/50 transition-colors">
                        <TableCell className="font-medium">{user.email}</TableCell>
                        <TableCell>{accessBadge(user)}</TableCell>
                        <TableCell>{tierControl(user)}</TableCell>
                        <TableCell className="text-right">{actionControl(user)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card border-card-border overflow-hidden">
        <CardHeader className="border-b border-border bg-muted/20">
          <CardTitle className="font-display uppercase tracking-tight text-xl flex items-center gap-2">
            <History className="h-5 w-5 text-primary" /> Access History
          </CardTitle>
          <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider pt-1">
            Read-only record of every admin grant and revoke
          </p>
        </CardHeader>
        <CardContent className="p-0">
          {auditLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : auditError || !auditLog ? (
            <div className="text-center py-16 text-destructive font-display">
              Failed to load access history.
            </div>
          ) : auditLog.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              No admin access changes yet.
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-display uppercase tracking-widest text-xs">When</TableHead>
                  <TableHead className="font-display uppercase tracking-widest text-xs">Action</TableHead>
                  <TableHead className="font-display uppercase tracking-widest text-xs">Target</TableHead>
                  <TableHead className="font-display uppercase tracking-widest text-xs">By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLog.map((entry) => (
                  <TableRow key={entry.id} className="hover:bg-muted/50 transition-colors">
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatTimestamp(entry.createdAt)}
                    </TableCell>
                    <TableCell>
                      {entry.action === "grant_admin" ? (
                        <Badge variant="outline" className="uppercase text-[10px] text-green-500 border-green-500/30">
                          {AUDIT_ACTION_LABELS[entry.action]}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="uppercase text-[10px] text-destructive border-destructive/30">
                          {AUDIT_ACTION_LABELS[entry.action] ?? entry.action}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">{entry.targetEmail}</TableCell>
                    <TableCell className="text-muted-foreground">{entry.actorEmail}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
