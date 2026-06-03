import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { MainLayout } from "@/components/layout/MainLayout";
import Landing from "@/pages/Landing";
import Roster from "@/pages/Roster";
import PlayerProfile from "@/pages/PlayerProfile";
import AdminDashboard from "@/pages/AdminDashboard";
import AdminCoaches from "@/pages/AdminCoaches";
import AdminTournaments from "@/pages/AdminTournaments";
import AdminTournamentDetail from "@/pages/AdminTournamentDetail";
import CoachInviteAccept from "@/pages/CoachInviteAccept";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <MainLayout>
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/roster" component={Roster} />
        <Route path="/players/:id" component={PlayerProfile} />
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/admin/coaches" component={AdminCoaches} />
        <Route path="/admin/tournaments" component={AdminTournaments} />
        <Route path="/admin/tournaments/:id" component={AdminTournamentDetail} />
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
