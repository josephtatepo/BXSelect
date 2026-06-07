import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCurrentUser,
  getGetCurrentUserQueryKey,
  useCreatePlayer,
  getListMyPlayersQueryKey,
  PlayerMediaInput,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, UserPlus, Film, Info } from "lucide-react";

type MediaRow = { category: string; title: string; url: string };

const POSITIONS = ["Point Guard", "Shooting Guard", "Small Forward", "Power Forward", "Center"];
const AGE_GROUPS = ["U12", "U13", "U14", "U15", "U16", "U17", "U18", "U21"];
const CATEGORIES = [
  { value: "highlights", label: "Highlights" },
  { value: "full_game", label: "Full Game" },
  { value: "drills", label: "Drills" },
];

export default function PlayerSubmit() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: user, isLoading: userLoading, isError } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });

  const createPlayer = useCreatePlayer();

  const [form, setForm] = useState({
    alias: "",
    position: "",
    ageGroup: "",
    heightCm: "",
    weightKg: "",
    wingspanCm: "",
    verticalLeapCm: "",
    graduationYear: "",
    location: "",
    bio: "",
    avatarUrl: "",
  });
  const [media, setMedia] = useState<MediaRow[]>([]);

  useEffect(() => {
    if (isError) setLocation("/login");
  }, [isError, setLocation]);

  const update = (key: keyof typeof form, value: string) => setForm(f => ({ ...f, [key]: value }));

  const addMediaRow = () => setMedia(m => [...m, { category: "highlights", title: "", url: "" }]);
  const updateMediaRow = (i: number, key: keyof MediaRow, value: string) =>
    setMedia(m => m.map((row, idx) => (idx === i ? { ...row, [key]: value } : row)));
  const removeMediaRow = (i: number) => setMedia(m => m.filter((_, idx) => idx !== i));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanMedia: PlayerMediaInput[] = media
      .filter(m => m.url.trim() && m.title.trim())
      .map(m => ({ category: m.category, title: m.title.trim(), url: m.url.trim() }));

    createPlayer.mutate(
      {
        data: {
          alias: form.alias.trim(),
          position: form.position,
          ageGroup: form.ageGroup,
          heightCm: Number(form.heightCm),
          weightKg: Number(form.weightKg),
          wingspanCm: Number(form.wingspanCm),
          verticalLeapCm: Number(form.verticalLeapCm),
          graduationYear: Number(form.graduationYear),
          bio: form.bio.trim(),
          location: form.location.trim() || undefined,
          avatarUrl: form.avatarUrl.trim() || undefined,
          media: cleanMedia.length ? cleanMedia : undefined,
        },
      },
      {
        onSuccess: () => {
          toast({
            title: "Profile submitted",
            description: "Your prospect is pending admin approval. You can track it from your dashboard.",
          });
          queryClient.invalidateQueries({ queryKey: getListMyPlayersQueryKey() });
          setLocation("/dashboard");
        },
        onError: () => {
          toast({ title: "Failed to submit profile", description: "Please check the fields and try again.", variant: "destructive" });
        },
      },
    );
  };

  if (userLoading) return null;
  if (!user) return null;

  const valid =
    form.alias.trim() &&
    form.position &&
    form.ageGroup &&
    form.heightCm &&
    form.weightKg &&
    form.wingspanCm &&
    form.verticalLeapCm &&
    form.graduationYear &&
    form.bio.trim();

  return (
    <div className="max-w-3xl mx-auto py-10 px-4 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-primary">
          <UserPlus className="h-5 w-5" />
          <span className="text-xs uppercase tracking-widest font-bold">New Prospect</span>
        </div>
        <h1 className="text-4xl font-display font-black uppercase tracking-tight text-foreground">Submit a Profile</h1>
        <p className="text-muted-foreground text-sm">
          Create a prospect profile for your athlete. Submissions are reviewed by our staff before appearing on the discovery roster.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
        <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
        <p>Skill ratings (the radar matrix) are evaluated and entered by BXSelect staff after review — you don't need to provide them here.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <Card className="bg-card border-card-border">
          <CardHeader>
            <CardTitle className="font-display uppercase tracking-tight text-xl">Identity & Position</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2 sm:col-span-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Alias / Handle *</Label>
              <Input value={form.alias} onChange={e => update("alias", e.target.value)} required className="bg-background" placeholder="e.g. Flash (no real names)" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Position *</Label>
              <Select value={form.position} onValueChange={v => update("position", v)}>
                <SelectTrigger className="bg-background"><SelectValue placeholder="Select position" /></SelectTrigger>
                <SelectContent>
                  {POSITIONS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Age Group *</Label>
              <Select value={form.ageGroup} onValueChange={v => update("ageGroup", v)}>
                <SelectTrigger className="bg-background"><SelectValue placeholder="Select age group" /></SelectTrigger>
                <SelectContent>
                  {AGE_GROUPS.map(a => <SelectItem key={a} value={a}>{a}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Graduation Year *</Label>
              <Input type="number" value={form.graduationYear} onChange={e => update("graduationYear", e.target.value)} required className="bg-background" placeholder="2029" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Location</Label>
              <Input value={form.location} onChange={e => update("location", e.target.value)} className="bg-background" placeholder="City, State" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Photo URL</Label>
              <Input value={form.avatarUrl} onChange={e => update("avatarUrl", e.target.value)} className="bg-background" placeholder="https://… (leave blank for initials)" />
              {form.avatarUrl.trim() && (
                <img src={form.avatarUrl} alt="Preview" className="mt-2 h-24 w-24 rounded-md object-cover border border-border" />
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-card-border">
          <CardHeader>
            <CardTitle className="font-display uppercase tracking-tight text-xl">Anthropometrics</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Height (cm) *</Label>
              <Input type="number" value={form.heightCm} onChange={e => update("heightCm", e.target.value)} required className="bg-background" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Weight (kg) *</Label>
              <Input type="number" value={form.weightKg} onChange={e => update("weightKg", e.target.value)} required className="bg-background" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Wingspan (cm) *</Label>
              <Input type="number" value={form.wingspanCm} onChange={e => update("wingspanCm", e.target.value)} required className="bg-background" />
            </div>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Vertical (cm) *</Label>
              <Input type="number" value={form.verticalLeapCm} onChange={e => update("verticalLeapCm", e.target.value)} required className="bg-background" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-card-border">
          <CardHeader>
            <CardTitle className="font-display uppercase tracking-tight text-xl">Scouting Description</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">Bio *</Label>
              <Textarea value={form.bio} onChange={e => update("bio", e.target.value)} required rows={5} className="bg-background resize-none" placeholder="Playing style, strengths, achievements..." />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-card-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="font-display uppercase tracking-tight text-xl flex items-center gap-2">
              <Film className="h-5 w-5 text-primary" /> Film Links
            </CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addMediaRow} className="font-display uppercase tracking-widest text-xs">
              <Plus className="h-4 w-4 mr-1" /> Add Video
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {media.length === 0 ? (
              <p className="text-sm text-muted-foreground">Paste YouTube, Vimeo, or direct MP4 links. Optional, but recommended.</p>
            ) : (
              media.map((row, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-[140px_1fr_auto] gap-3 items-end border-b border-border/50 pb-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">Category</Label>
                    <Select value={row.category} onValueChange={v => updateMediaRow(i, "category", v)}>
                      <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] uppercase tracking-widest text-muted-foreground">Title</Label>
                    <Input value={row.title} onChange={e => updateMediaRow(i, "title", e.target.value)} className="bg-background" placeholder="Video title" />
                    <Input value={row.url} onChange={e => updateMediaRow(i, "url", e.target.value)} className="bg-background" placeholder="https://youtube.com/watch?v=..." />
                  </div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeMediaRow(i)} className="text-destructive hover:text-destructive shrink-0">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => setLocation("/dashboard")} className="font-display uppercase tracking-widest">Cancel</Button>
          <Button type="submit" disabled={!valid || createPlayer.isPending} className="font-display uppercase tracking-widest">
            {createPlayer.isPending ? "Submitting..." : "Submit for Review"}
          </Button>
        </div>
      </form>
    </div>
  );
}
