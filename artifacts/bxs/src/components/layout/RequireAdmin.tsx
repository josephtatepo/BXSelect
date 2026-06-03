import { useEffect } from "react";
import { useLocation } from "wouter";
import {
  useGetCurrentUser,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";

export function RequireAdmin({
  children,
  superAdminOnly = false,
}: {
  children: React.ReactNode;
  superAdminOnly?: boolean;
}) {
  const [, setLocation] = useLocation();
  const { data: user, isLoading, isError } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });

  const allowed = user
    ? superAdminOnly
      ? user.isSuperAdmin
      : user.isAdmin
    : false;

  useEffect(() => {
    if (isLoading) return;
    if (isError || !user) {
      setLocation("/login");
    } else if (!allowed) {
      setLocation("/");
    }
  }, [isLoading, isError, user, allowed, setLocation]);

  if (isLoading) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!allowed) return null;

  return <>{children}</>;
}
