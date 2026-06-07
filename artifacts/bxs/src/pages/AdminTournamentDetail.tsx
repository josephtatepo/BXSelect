import { useState } from "react";
import { useParams, Link } from "wouter";
import { 
  useGetTournament, 
  useGetTournamentRoster, 
  useListPlayers,
  useAddRosterEntry,
  useRemoveRosterEntry,
  getGetTournamentQueryKey,
  getGetTournamentRosterQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Plus, Trash2, Calendar, MapPin, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminTournamentDetail() {
  const params = useParams();
  const id = params.id ? parseInt(params.id, 10) : 0;
  
  const { data: tournament, isLoading: isTournamentLoading, error } = useGetTournament(id, { query: { enabled: !!id, queryKey: getGetTournamentQueryKey(id) } });
  const { data: roster, isLoading: isRosterLoading } = useGetTournamentRoster(id, { query: { enabled: !!id, queryKey: getGetTournamentRosterQueryKey(id) } });
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const removeEntry = useRemoveRosterEntry();

  if (isTournamentLoading) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <Skeleton className="h-48 rounded-xl w-full" />
        <Skeleton className="h-[400px] rounded-xl w-full" />
      </div>
    );
  }

  if (error || !tournament) {
    return (
      <div className="text-center py-20 text-destructive font-display text-xl">
        Tournament not found.
      </div>
    );
  }

  const handleRemove = (entryId: number) => {
    if (confirm("Are you sure you want to remove this player from the roster?")) {
      removeEntry.mutate({ id, entryId }, {
        onSuccess: () => {
          toast({ title: "Player removed from roster" });
          queryClient.invalidateQueries({ queryKey: getGetTournamentRosterQueryKey(id) });
        },
        onError: () => {
          toast({ title: "Failed to remove player", variant: "destructive" });
        }
      });
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <Link href="/admin/tournaments" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Tournaments
      </Link>

      <div className="relative overflow-hidden rounded-xl bg-card border border-card-border p-8">
        <div className="absolute top-0 right-0 w-64 h-full bg-primary/5 pointer-events-none skew-x-12 translate-x-16" />
        
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-4">
            <Badge variant="outline" className={`uppercase text-[10px] tracking-widest ${
              tournament.status === 'active' ? 'text-green-500 border-green-500/30 bg-green-500/10' : 
              tournament.status === 'upcoming' ? 'text-primary border-primary/30 bg-primary/10' : 
              'text-muted-foreground border-border'
            }`}>
              {tournament.status}
            </Badge>
            <h1 className="text-4xl md:text-5xl font-display font-black uppercase tracking-tight text-foreground">
              {tournament.name}
            </h1>
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground font-medium">
              {tournament.location && (
                <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" /> {tournament.location}</div>
              )}
              {(tournament.startDate || tournament.endDate) && (
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-primary" /> 
                  {tournament.startDate || '?'} {tournament.endDate ? `— ${tournament.endDate}` : ''}
                </div>
              )}
            </div>
          </div>
          
          <div className="bg-background/50 border border-border p-4 rounded-xl text-center min-w-[120px]">
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Roster Size</div>
            <div className="text-3xl font-display font-bold text-foreground">{roster?.length || 0}</div>
          </div>
        </div>
      </div>

      <Card className="bg-card border-card-border overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between border-b border-border bg-muted/20">
          <CardTitle className="font-display uppercase tracking-tight text-xl">Team Sheet</CardTitle>
          <AddPlayerDialog tournamentId={id} />
        </CardHeader>
        <CardContent className="p-0">
          {isRosterLoading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : roster?.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-muted-foreground mb-4">The roster is empty.</p>
              <AddPlayerDialog tournamentId={id} variant="default" />
            </div>
          ) : (
            <>
              {/* Mobile: stacked cards */}
              <div className="divide-y divide-border md:hidden">
                {roster?.map((entry) => (
                  <div key={entry.id} className="flex items-center gap-3 p-4">
                    <span className="w-6 shrink-0 text-center font-mono font-bold text-muted-foreground">
                      {entry.jerseyNumber || '-'}
                    </span>
                    <div className="h-10 w-10 shrink-0 rounded-md overflow-hidden bg-background border border-border">
                      {entry.playerAvatarUrl ? (
                        <img src={entry.playerAvatarUrl} alt={entry.playerAlias} className="h-full w-full object-cover object-top" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-primary/20 text-primary text-xs font-bold font-display uppercase">
                          {entry.playerAlias.substring(0, 2)}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link href={`/players/${entry.playerId}`} className="font-medium hover:text-primary transition-colors hover:underline underline-offset-4">
                        {entry.playerAlias}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="font-mono text-[10px]">{entry.playerPosition}</Badge>
                        <span className="font-mono text-xs text-muted-foreground">J/S {entry.jerseySize || '-'}/{entry.shortSize || '-'}</span>
                        <Badge variant="outline" className={`uppercase text-[10px] ${
                          entry.status === 'confirmed' ? 'text-green-500 border-green-500/30' :
                          entry.status === 'declined' ? 'text-destructive border-destructive/30' :
                          'text-amber-500 border-amber-500/30'
                        }`}>
                          {entry.status}
                        </Badge>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleRemove(entry.id)}>
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Remove</span>
                    </Button>
                  </div>
                ))}
              </div>

              {/* Desktop: table */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-[80px] text-center font-display uppercase tracking-widest text-xs">#</TableHead>
                      <TableHead className="font-display uppercase tracking-widest text-xs">Player Alias</TableHead>
                      <TableHead className="w-[100px] font-display uppercase tracking-widest text-xs">Pos</TableHead>
                      <TableHead className="w-[120px] font-display uppercase tracking-widest text-xs">Sizes (J/S)</TableHead>
                      <TableHead className="w-[120px] font-display uppercase tracking-widest text-xs">Status</TableHead>
                      <TableHead className="w-[80px] text-right"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roster?.map((entry) => (
                      <TableRow key={entry.id} className="hover:bg-muted/50 transition-colors">
                        <TableCell className="text-center font-mono font-bold text-muted-foreground">
                          {entry.jerseyNumber || '-'}
                        </TableCell>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-md overflow-hidden bg-background border border-border">
                              {entry.playerAvatarUrl ? (
                                <img src={entry.playerAvatarUrl} alt={entry.playerAlias} className="h-full w-full object-cover object-top" />
                              ) : (
                                <div className="h-full w-full flex items-center justify-center bg-primary/20 text-primary text-xs font-bold font-display uppercase">
                                  {entry.playerAlias.substring(0, 2)}
                                </div>
                              )}
                            </div>
                            <Link href={`/players/${entry.playerId}`} className="hover:text-primary transition-colors hover:underline underline-offset-4">
                              {entry.playerAlias}
                            </Link>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="font-mono text-[10px]">{entry.playerPosition}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-sm text-muted-foreground">
                          {entry.jerseySize || '-'}/{entry.shortSize || '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`uppercase text-[10px] ${
                            entry.status === 'confirmed' ? 'text-green-500 border-green-500/30' :
                            entry.status === 'declined' ? 'text-destructive border-destructive/30' :
                            'text-amber-500 border-amber-500/30'
                          }`}>
                            {entry.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10" onClick={() => handleRemove(entry.id)}>
                            <Trash2 className="h-4 w-4" />
                            <span className="sr-only">Remove</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AddPlayerDialog({ tournamentId, variant = "outline" }: { tournamentId: number, variant?: "default" | "outline" }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ jerseyNumber: "", jerseySize: "", shortSize: "", status: "invited" });
  
  const { data: players } = useListPlayers();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const addPlayer = useAddRosterEntry();

  const filteredPlayers = players?.filter(p => p.alias.toLowerCase().includes(search.toLowerCase())) || [];
  const selectedPlayer = players?.find(p => p.id === selectedPlayerId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlayerId) return;

    addPlayer.mutate({ 
      id: tournamentId,
      data: { 
        playerId: selectedPlayerId,
        jerseyNumber: formData.jerseyNumber ? parseInt(formData.jerseyNumber, 10) : undefined,
        jerseySize: formData.jerseySize || undefined,
        shortSize: formData.shortSize || undefined,
        status: formData.status
      } 
    }, {
      onSuccess: () => {
        toast({ title: "Player added to roster" });
        queryClient.invalidateQueries({ queryKey: getGetTournamentRosterQueryKey(tournamentId) });
        setOpen(false);
        // Reset form
        setSelectedPlayerId(null);
        setSearch("");
        setFormData({ jerseyNumber: "", jerseySize: "", shortSize: "", status: "invited" });
      },
      onError: () => {
        toast({ title: "Failed to add player", variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} className="font-display uppercase tracking-widest text-xs h-9">
          <Plus className="mr-2 h-4 w-4" /> Add Player
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] bg-card border-border max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight text-2xl">Add to Roster</DialogTitle>
        </DialogHeader>
        
        {!selectedPlayerId ? (
          <div className="space-y-4 pt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search players by alias..." 
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 bg-background"
              />
            </div>
            
            <div className="border border-border rounded-md overflow-hidden max-h-[300px] overflow-y-auto bg-background/50">
              {filteredPlayers.length === 0 ? (
                <div className="p-4 text-center text-sm text-muted-foreground">No players found</div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredPlayers.map(player => (
                    <div 
                      key={player.id} 
                      className="flex items-center justify-between p-3 hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => setSelectedPlayerId(player.id)}
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-md bg-muted overflow-hidden border border-border">
                          {player.avatarUrl ? (
                            <img src={player.avatarUrl} alt={player.alias} className="h-full w-full object-cover object-top" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center bg-primary/20 text-primary text-xs font-bold uppercase">
                              {player.alias.substring(0,2)}
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="font-bold">{player.alias}</div>
                          <div className="text-xs text-muted-foreground flex gap-2">
                            <span>{player.position}</span>
                            <span>•</span>
                            <span>Class of {player.graduationYear}</span>
                          </div>
                        </div>
                      </div>
                      <Badge variant="secondary" className="font-mono text-xs text-primary">{player.overallRating}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 pt-4 animate-in slide-in-from-right-4 duration-300">
            <div className="flex items-center justify-between p-4 bg-muted/30 border border-border rounded-lg">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-md bg-muted overflow-hidden border border-border">
                  {selectedPlayer?.avatarUrl ? (
                    <img src={selectedPlayer.avatarUrl} alt={selectedPlayer.alias} className="h-full w-full object-cover object-top" />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-primary/20 text-primary text-sm font-bold uppercase">
                      {selectedPlayer?.alias?.substring(0,2)}
                    </div>
                  )}
                </div>
                <div>
                  <div className="font-display font-bold text-lg">{selectedPlayer?.alias}</div>
                  <div className="text-xs text-muted-foreground uppercase tracking-widest">{selectedPlayer?.position} • OVR {selectedPlayer?.overallRating}</div>
                </div>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedPlayerId(null)} className="text-xs">
                Change Player
              </Button>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="r-jersey" className="text-xs uppercase tracking-widest text-muted-foreground">Jersey Number</Label>
                <Input id="r-jersey" type="number" value={formData.jerseyNumber} onChange={e => setFormData({...formData, jerseyNumber: e.target.value})} className="bg-background font-mono" placeholder="0-99" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="r-status" className="text-xs uppercase tracking-widest text-muted-foreground">Initial Status</Label>
                <Select value={formData.status} onValueChange={(val) => setFormData({...formData, status: val})}>
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="invited">Invited</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="declined">Declined</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="bg-background/50 border border-border p-4 rounded-lg space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest border-b border-border pb-2">Gear Sizing</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="r-jsize" className="text-xs uppercase tracking-widest text-muted-foreground">Jersey Size</Label>
                  <Select value={formData.jerseySize} onValueChange={(val) => setFormData({...formData, jerseySize: val})}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Size" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="S">Small (S)</SelectItem>
                      <SelectItem value="M">Medium (M)</SelectItem>
                      <SelectItem value="L">Large (L)</SelectItem>
                      <SelectItem value="XL">X-Large (XL)</SelectItem>
                      <SelectItem value="2XL">2X-Large (2XL)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="r-ssize" className="text-xs uppercase tracking-widest text-muted-foreground">Shorts Size</Label>
                  <Select value={formData.shortSize} onValueChange={(val) => setFormData({...formData, shortSize: val})}>
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Size" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="S">Small (S)</SelectItem>
                      <SelectItem value="M">Medium (M)</SelectItem>
                      <SelectItem value="L">Large (L)</SelectItem>
                      <SelectItem value="XL">X-Large (XL)</SelectItem>
                      <SelectItem value="2XL">2X-Large (2XL)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            
            <div className="pt-4 flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={addPlayer.isPending} className="font-display uppercase tracking-widest">
                {addPlayer.isPending ? "Adding..." : "Add to Roster"}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
