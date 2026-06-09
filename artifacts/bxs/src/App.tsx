import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MainLayout } from "@/components/layout/MainLayout";
import { RequireAdmin } from "@/components/layout/RequireAdmin";
import Landing from "@/pages/Landing";
import Blueprint from "@/pages/Blueprint";
import Roster from "@/pages/Roster";
import PlayerProfile from "@/pages/PlayerProfile";
import AdminDashboard from "@/pages/AdminDashboard";
import AdminCoaches from "@/pages/AdminCoaches";
import AdminPlayers from "@/pages/AdminPlayers";
import AdminTournaments from "@/pages/AdminTournaments";
import AdminTournamentDetail from "@/pages/AdminTournamentDetail";
import AdminUsers from "@/pages/AdminUsers";
import AdminAccessRequests from "@/pages/AdminAccessRequests";
import CoachInviteAccept from "@/pages/CoachInviteAccept";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import PlayerSubmit from "@/pages/PlayerSubmit";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <MainLayout>
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/blueprint" component={Blueprint} />
        <Route path="/roster" component={Roster} />
        <Route path="/players/new" component={PlayerSubmit} />
        <Route path="/players/:id" component={PlayerProfile} />
        <Route path="/admin">
          <RequireAdmin><AdminDashboard /></RequireAdmin>
        </Route>
        <Route path="/admin/players">
          <RequireAdmin><AdminPlayers /></RequireAdmin>
        </Route>
        <Route path="/admin/users">
          <RequireAdmin superAdminOnly><AdminUsers /></RequireAdmin>
        </Route>
        <Route path="/admin/coaches">
          <RequireAdmin><AdminCoaches /></RequireAdmin>
        </Route>
        <Route path="/admin/access-requests">
          <RequireAdmin><AdminAccessRequests /></RequireAdmin>
        </Route>
        <Route path="/admin/tournaments">
          <RequireAdmin><AdminTournaments /></RequireAdmin>
        </Route>
        <Route path="/admin/tournaments/:id">
          {(params) => (
            <RequireAdmin>
              <AdminTournamentDetail key={params.id} />
            </RequireAdmin>
          )}
        </Route>
        <Route path="/invite/:token" component={CoachInviteAccept} />
        <Route path="/login" component={Login} />
        <Route path="/dashboard" component={Dashboard} />
        <Route component={NotFound} />
      </Switch>
    </MainLayout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
