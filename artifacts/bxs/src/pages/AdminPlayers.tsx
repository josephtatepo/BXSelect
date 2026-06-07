import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListAdminPlayers,
  getListAdminPlayersQueryKey,
  useCreatePlayer,
  useUpdatePlayer,
  useDeletePlayer,
  useUpdatePlayerStatus,
  useSetPlayerMetrics,
  useAddPlayerMedia,
  useDeletePlayerMedia,
  useGetPlayerMedia,
  getGetPlayerMediaQueryKey,
  getListPlayersQueryKey,
  AdminPlayer,
  PlayerMediaInput,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Pencil, Trash2, Check, X, Activity, Film, Plus, Users } from "lucide-react";

const POSITIONS = ["Point Guard", "Shooting Guard", "Small Forward", "Power Forward", "Center"];
const AGE_GROUPS = ["U12", "U13", "U14", "U15", "U16", "U17", "U18", "U21"];
const CATEGORIES = [
  { value: "highlights", label: "Highlights" },
  { value: "full_game", label: "Full Game" },
  { value: "drills", label: "Drills" },
];

const SKILLS: { key: string; label: string }[] = [
  { key: "weakHandFinishing", label: "Weak Hand Finishing" },
  { key: "ballHandlingPressure", label: "Ball Handling (Pressure)" },
  { key: "assistToTurnoverRatio", label: "Assist/Turnover Ratio" },
  { key: "catchAndShootEfficiency", label: "Catch & Shoot Efficiency" },
  { key: "helpSideRotation", label: "Help-Side Rotation" },
  { key: "offBallSpacing", label: "Off-Ball Spacing" },
  { key: "basketballIQ", label: "Basketball IQ" },
  { key: "structuralGrit", label: "Structural Grit" },
];

function statusStyles(status: string) {
  switch (status) {
    case "active":
      return "text-green-500 border-green-500/30";
    case "pending":
      return "text-amber-500 border-amber-500/30";
    default:
      return "text-muted-foreground border-border";
  }
}

export default function AdminPlayers() {
  const { data: players, isLoading } = useListAdminPlayers();

  const pending = players?.filter(p => p.status === "pending") ?? [];
  const active = players?.filter(p => p.status === "active") ?? [];
  const inactive = players?.filter(p => p.status === "inactive") ?? [];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <Users className="h-7 w-7 text-primary" />
            <h1 className="text-4xl font-display font-bold uppercase tracking-tight text-foreground">Player Registry</h1>
          </div>
          <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider">Review · Rate · Approve Prospects</p>
        </div>
        <CreatePlayerDialog />
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-56 rounded-xl" />)}
        </div>
      ) : (
        <Tabs defaultValue="pending" className="w-full">
          <TabsList className="grid w-full max-w-xl grid-cols-3 mb-8 bg-card border border-border">
            <TabsTrigger value="pending" className="font-display uppercase tracking-wider text-xs">Pending ({pending.length})</TabsTrigger>
            <TabsTrigger value="active" className="font-display uppercase tracking-wider text-xs">Active ({active.length})</TabsTrigger>
            <TabsTrigger value="inactive" className="font-display uppercase tracking-wider text-xs">Inactive ({inactive.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="pending"><PlayerGrid players={pending} emptyText="No pending submissions." /></TabsContent>
          <TabsContent value="active"><PlayerGrid players={active} emptyText="No active players." /></TabsContent>
          <TabsContent value="inactive"><PlayerGrid players={inactive} emptyText="No inactive players." /></TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function PlayerGrid({ players, emptyText }: { players: AdminPlayer[]; emptyText: string }) {
  if (players.length === 0) {
    return (
      <div className="text-center py-12 border border-dashed border-border rounded-xl bg-card/50">
        <p className="text-muted-foreground">{emptyText}</p>
      </div>
    );
  }
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {players.map(player => <PlayerCard key={player.id} player={player} />)}
    </div>
  );
}

function PlayerCard({ player }: { player: AdminPlayer }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updateStatus = useUpdatePlayerStatus();
  const deletePlayer = useDeletePlayer();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListAdminPlayersQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListPlayersQueryKey() });
  };

  const setStatus = (status: string) => {
    updateStatus.mutate({ id: player.id, data: { status } }, {
      onSuccess: () => { toast({ title: `Player marked ${status}` }); invalidate(); },
      onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
    });
  };

  const handleDelete = () => {
    deletePlayer.mutate({ id: player.id }, {
      onSuccess: () => { toast({ title: "Player deleted" }); invalidate(); },
      onError: () => toast({ title: "Failed to delete player", variant: "destructive" }),
    });
  };

  return (
    <Card className="bg-card border-card-border overflow-hidden flex flex-col">
      <div className="h-1.5 bg-primary w-full" />
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="font-display uppercase tracking-tight text-xl truncate" title={player.alias}>{player.alias}</CardTitle>
            <div className="text-sm text-muted-foreground truncate">{player.position} · {player.ageGroup} · Class {player.graduationYear}</div>
          </div>
          <Badge variant="outline" className={`uppercase text-[10px] shrink-0 ${statusStyles(player.status)}`}>{player.status}</Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-2 flex-1 flex flex-col gap-4">
        <div className="flex items-center gap-4 text-sm">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">OVR</span>
            <span className="font-display font-black text-2xl text-foreground">{player.overallRating > 0 ? player.overallRating : <span className="text-base text-muted-foreground">Unrated</span>}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">Measurables</span>
            <span className="font-mono text-foreground">{player.heightCm}cm / {player.weightKg}kg</span>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap gap-2 pt-2 border-t border-border">
          {player.status !== "active" ? (
            <Button size="sm" onClick={() => setStatus("active")} disabled={updateStatus.isPending} className="font-display uppercase tracking-widest text-[10px] h-8">
              <Check className="h-3 w-3 mr-1" /> Approve
            </Button>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setStatus("inactive")} disabled={updateStatus.isPending} className="font-display uppercase tracking-widest text-[10px] h-8">
              <X className="h-3 w-3 mr-1" /> Deactivate
            </Button>
          )}
          <MetricsDialog player={player} />
          <MediaDialog player={player} />
          <EditPlayerDialog player={player} />
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive h-8 px-2">
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-card border-border">
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {player.alias}?</AlertDialogTitle>
                <AlertDialogDescription>This permanently removes the player, their skills, and film. This cannot be undone.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}

function MetricsDialog({ player }: { player: AdminPlayer }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const setMetrics = useSetPlayerMetrics();
  const [values, setValues] = useState<Record<string, number>>(
    Object.fromEntries(SKILLS.map(s => [s.key, 50])),
  );

  const ovr = Math.round(SKILLS.reduce((sum, s) => sum + (values[s.key] ?? 0), 0) / SKILLS.length);

  const handleSave = () => {
    setMetrics.mutate({ id: player.id, data: values as any }, {
      onSuccess: () => {
        toast({ title: "Skills saved", description: `OVR recomputed to ${ovr}.` });
        queryClient.invalidateQueries({ queryKey: getListAdminPlayersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListPlayersQueryKey() });
        setOpen(false);
      },
      onError: () => toast({ title: "Failed to save skills", variant: "destructive" }),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="font-display uppercase tracking-widest text-[10px] h-8">
          <Activity className="h-3 w-3 mr-1" /> Skills
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[520px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight text-2xl">Skill Matrix — {player.alias}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5 pt-2 max-h-[55vh] overflow-y-auto pr-2">
          {SKILLS.map(skill => (
            <div key={skill.key} className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">{skill.label}</Label>
                <span className="font-mono text-sm font-bold text-foreground w-8 text-right">{values[skill.key]}</span>
              </div>
              <Slider
                value={[values[skill.key]]}
                min={0}
                max={100}
                step={1}
                onValueChange={([v]) => setValues(prev => ({ ...prev, [skill.key]: v }))}
              />
            </div>
          ))}
        </div>
        <DialogFooter className="flex-row items-center justify-between gap-3 sm:justify-between border-t border-border pt-4">
          <div className="flex flex-col leading-none">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground whitespace-nowrap">Computed OVR</span>
            <span className="font-display font-black text-2xl text-primary">{ovr}</span>
          </div>
          <Button onClick={handleSave} disabled={setMetrics.isPending} className="font-display uppercase tracking-widest shrink-0">
            {setMetrics.isPending ? "Saving..." : "Save Skills"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MediaDialog({ player }: { player: AdminPlayer }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: media, isLoading } = useGetPlayerMedia(player.id, {
    query: { enabled: open, queryKey: getGetPlayerMediaQueryKey(player.id) },
  });
  const addMedia = useAddPlayerMedia();
  const deleteMedia = useDeletePlayerMedia();
  const [form, setForm] = useState<PlayerMediaInput>({ category: "highlights", title: "", url: "" });

  const refresh = () => queryClient.invalidateQueries({ queryKey: getGetPlayerMediaQueryKey(player.id) });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.url.trim()) return;
    addMedia.mutate({ id: player.id, data: { category: form.category, title: form.title.trim(), url: form.url.trim() } }, {
      onSuccess: () => { toast({ title: "Video added" }); setForm({ category: "highlights", title: "", url: "" }); refresh(); },
      onError: () => toast({ title: "Failed to add video", variant: "destructive" }),
    });
  };

  const handleDelete = (mediaId: number) => {
    deleteMedia.mutate({ id: player.id, mediaId }, {
      onSuccess: () => { toast({ title: "Video removed" }); refresh(); },
      onError: () => toast({ title: "Failed to remove video", variant: "destructive" }),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="font-display uppercase tracking-widest text-[10px] h-8">
          <Film className="h-3 w-3 mr-1" /> Film
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight text-2xl">Film — {player.alias}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-3 items-end border-b border-border pb-4">
            <div className="space-y-2">
              <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">Category</Label>
              <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
                <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="bg-background" placeholder="Title" />
              <Input value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} className="bg-background" placeholder="https://youtube.com/watch?v=..." />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" size="sm" disabled={addMedia.isPending || !form.title.trim() || !form.url.trim()} className="font-display uppercase tracking-widest text-xs">
                <Plus className="h-3 w-3 mr-1" /> Add Video
              </Button>
            </div>
          </form>

          <div className="max-h-[40vh] overflow-y-auto space-y-2 pr-2">
            {isLoading ? (
              <Skeleton className="h-12 w-full" />
            ) : !media || media.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No film linked yet.</p>
            ) : (
              media.map(item => (
                <div key={item.id} className="flex items-center justify-between gap-3 p-2 rounded bg-background/50 border border-border">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">{item.title}</div>
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{item.category}</div>
                  </div>
                  <Button size="icon" variant="ghost" onClick={() => handleDelete(item.id)} className="text-destructive hover:text-destructive h-8 w-8 shrink-0">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type CoreForm = {
  alias: string; position: string; ageGroup: string;
  heightCm: string; weightKg: string; wingspanCm: string; verticalLeapCm: string;
  graduationYear: string; location: string; bio: string; avatarUrl: string;
};

function CoreFields({ form, setForm }: { form: CoreForm; setForm: (f: CoreForm) => void }) {
  const u = (key: keyof CoreForm, value: string) => setForm({ ...form, [key]: value });
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-2 col-span-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Alias *</Label>
        <Input value={form.alias} onChange={e => u("alias", e.target.value)} className="bg-background" />
      </div>
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Position *</Label>
        <Select value={form.position} onValueChange={v => u("position", v)}>
          <SelectTrigger className="bg-background"><SelectValue placeholder="Select" /></SelectTrigger>
          <SelectContent>{POSITIONS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Age Group *</Label>
        <Select value={form.ageGroup} onValueChange={v => u("ageGroup", v)}>
          <SelectTrigger className="bg-background"><SelectValue placeholder="Select" /></SelectTrigger>
          <SelectContent>{AGE_GROUPS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Height (cm) *</Label>
        <Input type="number" value={form.heightCm} onChange={e => u("heightCm", e.target.value)} className="bg-background" />
      </div>
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Weight (kg) *</Label>
        <Input type="number" value={form.weightKg} onChange={e => u("weightKg", e.target.value)} className="bg-background" />
      </div>
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Wingspan (cm) *</Label>
        <Input type="number" value={form.wingspanCm} onChange={e => u("wingspanCm", e.target.value)} className="bg-background" />
      </div>
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Vertical (cm) *</Label>
        <Input type="number" value={form.verticalLeapCm} onChange={e => u("verticalLeapCm", e.target.value)} className="bg-background" />
      </div>
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Graduation Year *</Label>
        <Input type="number" value={form.graduationYear} onChange={e => u("graduationYear", e.target.value)} className="bg-background" />
      </div>
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Location</Label>
        <Input value={form.location} onChange={e => u("location", e.target.value)} className="bg-background" />
      </div>
      <div className="space-y-2 col-span-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Photo URL</Label>
        <Input value={form.avatarUrl} onChange={e => u("avatarUrl", e.target.value)} className="bg-background" placeholder="https://… (leave blank for initials)" />
        {form.avatarUrl.trim() && (
          <img src={form.avatarUrl} alt="Preview" className="mt-2 h-24 w-24 rounded-md object-cover border border-border" />
        )}
      </div>
      <div className="space-y-2 col-span-2">
        <Label className="text-xs uppercase tracking-widest text-muted-foreground">Bio *</Label>
        <Textarea value={form.bio} onChange={e => u("bio", e.target.value)} rows={3} className="bg-background resize-none" />
      </div>
    </div>
  );
}

const emptyForm: CoreForm = {
  alias: "", position: "", ageGroup: "", heightCm: "", weightKg: "",
  wingspanCm: "", verticalLeapCm: "", graduationYear: "", location: "", bio: "", avatarUrl: "",
};

function coreValid(f: CoreForm) {
  return f.alias.trim() && f.position && f.ageGroup && f.heightCm && f.weightKg &&
    f.wingspanCm && f.verticalLeapCm && f.graduationYear && f.bio.trim();
}

function CreatePlayerDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<CoreForm>(emptyForm);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createPlayer = useCreatePlayer();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createPlayer.mutate({
      data: {
        alias: form.alias.trim(), position: form.position, ageGroup: form.ageGroup,
        heightCm: Number(form.heightCm), weightKg: Number(form.weightKg),
        wingspanCm: Number(form.wingspanCm), verticalLeapCm: Number(form.verticalLeapCm),
        graduationYear: Number(form.graduationYear), bio: form.bio.trim(),
        location: form.location.trim() || undefined,
        avatarUrl: form.avatarUrl.trim() || undefined,
      },
    }, {
      onSuccess: () => {
        toast({ title: "Player created", description: "Set skills and approve to publish." });
        queryClient.invalidateQueries({ queryKey: getListAdminPlayersQueryKey() });
        setForm(emptyForm);
        setOpen(false);
      },
      onError: () => toast({ title: "Failed to create player", variant: "destructive" }),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="font-display uppercase tracking-widest text-xs h-10">
          <UserPlus className="mr-2 h-4 w-4" /> Create Player
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight text-2xl">Create Player</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2 max-h-[65vh] overflow-y-auto pr-2">
          <CoreFields form={form} setForm={setForm} />
          <DialogFooter>
            <Button type="submit" disabled={!coreValid(form) || createPlayer.isPending} className="font-display uppercase tracking-widest">
              {createPlayer.isPending ? "Creating..." : "Create Player"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditPlayerDialog({ player }: { player: AdminPlayer }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updatePlayer = useUpdatePlayer();
  const [form, setForm] = useState<CoreForm>({
    alias: player.alias, position: player.position, ageGroup: player.ageGroup,
    heightCm: String(player.heightCm), weightKg: String(player.weightKg),
    wingspanCm: String(player.wingspanCm), verticalLeapCm: String(player.verticalLeapCm),
    graduationYear: String(player.graduationYear), location: player.location ?? "", bio: player.bio,
    avatarUrl: player.avatarUrl ?? "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlayer.mutate({
      id: player.id,
      data: {
        alias: form.alias.trim(), position: form.position, ageGroup: form.ageGroup,
        heightCm: Number(form.heightCm), weightKg: Number(form.weightKg),
        wingspanCm: Number(form.wingspanCm), verticalLeapCm: Number(form.verticalLeapCm),
        graduationYear: Number(form.graduationYear), bio: form.bio.trim(),
        location: form.location.trim() || null,
        avatarUrl: form.avatarUrl.trim() || null,
      },
    }, {
      onSuccess: () => {
        toast({ title: "Player updated" });
        queryClient.invalidateQueries({ queryKey: getListAdminPlayersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListPlayersQueryKey() });
        setOpen(false);
      },
      onError: () => toast({ title: "Failed to update player", variant: "destructive" }),
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="font-display uppercase tracking-widest text-[10px] h-8">
          <Pencil className="h-3 w-3 mr-1" /> Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[560px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight text-2xl">Edit — {player.alias}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-2 max-h-[65vh] overflow-y-auto pr-2">
          <CoreFields form={form} setForm={setForm} />
          <DialogFooter>
            <Button type="submit" disabled={!coreValid(form) || updatePlayer.isPending} className="font-display uppercase tracking-widest">
              {updatePlayer.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
