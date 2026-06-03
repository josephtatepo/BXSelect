import { useState } from "react";
import { useListTournaments, useCreateTournament, getListTournamentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, MapPin, Plus, Users, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminTournaments() {
  const { data: tournaments, isLoading } = useListTournaments();
  
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-2">
          <h1 className="text-4xl font-display font-bold uppercase tracking-tight text-foreground">Tournament Engine</h1>
          <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider">Manage Events & Team Sheets</p>
        </div>
        <CreateTournamentDialog />
      </div>

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-64 rounded-xl" />)}
        </div>
      ) : tournaments?.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-border rounded-xl bg-card/50">
          <TrophyIcon className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-xl font-display font-bold uppercase tracking-tight mb-2">No Tournaments Found</h3>
          <p className="text-muted-foreground">Create your first tournament to start building rosters.</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {tournaments?.map(tournament => (
            <Card key={tournament.id} className="bg-card border-card-border flex flex-col hover:border-primary/50 transition-colors group">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start gap-4">
                  <CardTitle className="font-display uppercase tracking-tight text-xl leading-tight group-hover:text-primary transition-colors">
                    {tournament.name}
                  </CardTitle>
                  <Badge variant="outline" className={`uppercase text-[10px] shrink-0 ${
                    tournament.status === 'active' ? 'text-green-500 border-green-500/30' : 
                    tournament.status === 'upcoming' ? 'text-primary border-primary/30' : 
                    'text-muted-foreground border-border'
                  }`}>
                    {tournament.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 space-y-4">
                <div className="space-y-2 text-sm text-muted-foreground">
                  {tournament.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary/70 shrink-0" />
                      <span className="truncate">{tournament.location}</span>
                    </div>
                  )}
                  {(tournament.startDate || tournament.endDate) && (
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-primary/70 shrink-0" />
                      <span className="truncate">
                        {tournament.startDate || '?'} {tournament.endDate ? `— ${tournament.endDate}` : ''}
                      </span>
                    </div>
                  )}
                  {tournament.ageGroup && (
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary/70 shrink-0" />
                      <span className="truncate">Class / Age: {tournament.ageGroup}</span>
                    </div>
                  )}
                </div>
                {tournament.description && (
                  <p className="text-sm text-muted-foreground/80 line-clamp-2 mt-4 pt-4 border-t border-border">
                    {tournament.description}
                  </p>
                )}
              </CardContent>
              <CardFooter className="pt-4 border-t border-border bg-background/50 mt-auto">
                <Link href={`/admin/tournaments/${tournament.id}`} className="w-full">
                  <Button variant="ghost" className="w-full justify-between font-display uppercase tracking-widest text-xs hover:text-primary hover:bg-primary/10">
                    Manage Roster <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function TrophyIcon(props: any) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  );
}

function CreateTournamentDialog() {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ 
    name: "", location: "", startDate: "", endDate: "", ageGroup: "", description: "", status: "upcoming" 
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createTournament = useCreateTournament();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createTournament.mutate({ 
      data: { 
        name: formData.name, 
        location: formData.location || undefined,
        startDate: formData.startDate || undefined,
        endDate: formData.endDate || undefined,
        ageGroup: formData.ageGroup || undefined,
        description: formData.description || undefined,
        status: formData.status
      } 
    }, {
      onSuccess: () => {
        toast({ title: "Tournament created successfully" });
        queryClient.invalidateQueries({ queryKey: getListTournamentsQueryKey() });
        setOpen(false);
        setFormData({ name: "", location: "", startDate: "", endDate: "", ageGroup: "", description: "", status: "upcoming" });
      },
      onError: () => {
        toast({ title: "Failed to create tournament", variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="font-display uppercase tracking-widest text-xs h-10">
          <Plus className="mr-2 h-4 w-4" /> New Tournament
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight text-2xl">Create Event</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="t-name" className="text-xs uppercase tracking-widest text-muted-foreground">Event Name *</Label>
            <Input id="t-name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-background" placeholder="e.g. Peach Jam 2025" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="t-loc" className="text-xs uppercase tracking-widest text-muted-foreground">Location</Label>
              <Input id="t-loc" value={formData.location} onChange={e => setFormData({...formData, location: e.target.value})} className="bg-background" placeholder="City, State" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-age" className="text-xs uppercase tracking-widest text-muted-foreground">Age Group / Class</Label>
              <Input id="t-age" value={formData.ageGroup} onChange={e => setFormData({...formData, ageGroup: e.target.value})} className="bg-background" placeholder="e.g. Class of 2026" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-start" className="text-xs uppercase tracking-widest text-muted-foreground">Start Date</Label>
              <Input id="t-start" type="date" value={formData.startDate} onChange={e => setFormData({...formData, startDate: e.target.value})} className="bg-background" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-end" className="text-xs uppercase tracking-widest text-muted-foreground">End Date</Label>
              <Input id="t-end" type="date" value={formData.endDate} onChange={e => setFormData({...formData, endDate: e.target.value})} className="bg-background" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-status" className="text-xs uppercase tracking-widest text-muted-foreground">Status</Label>
            <Select value={formData.status} onValueChange={(val) => setFormData({...formData, status: val})}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="upcoming">Upcoming</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-desc" className="text-xs uppercase tracking-widest text-muted-foreground">Description</Label>
            <Textarea id="t-desc" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} className="bg-background resize-none" rows={3} />
          </div>
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={createTournament.isPending || !formData.name} className="font-display uppercase tracking-widest">
              {createTournament.isPending ? "Creating..." : "Create Tournament"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
