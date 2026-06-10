import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useUpdatePlayer,
  getGetPlayerQueryKey,
  PlayerProfile,
  PlayerUpdate,
} from "@workspace/api-client-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PhotoUpload } from "@/components/player/PhotoUpload";

const POSITIONS = [
  "Point Guard",
  "Shooting Guard",
  "Small Forward",
  "Power Forward",
  "Center",
];
const AGE_GROUPS = ["U12", "U13", "U14", "U15", "U16", "U17", "U18", "U21"];

type Props = {
  player: PlayerProfile;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type FormState = {
  alias: string;
  position: string;
  ageGroup: string;
  heightCm: string;
  weightKg: string;
  wingspanCm: string;
  verticalLeapCm: string;
  graduationYear: string;
  location: string;
  bio: string;
  avatarUrl: string;
};

function toForm(p: PlayerProfile): FormState {
  return {
    alias: p.alias,
    position: p.position,
    ageGroup: p.ageGroup,
    heightCm: String(p.heightCm),
    weightKg: String(p.weightKg),
    wingspanCm: String(p.wingspanCm),
    verticalLeapCm: String(p.verticalLeapCm),
    graduationYear: String(p.graduationYear),
    location: p.location ?? "",
    bio: p.bio,
    avatarUrl: p.avatarUrl ?? "",
  };
}

export function PlayerEditDialog({ player, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updatePlayer = useUpdatePlayer();

  const [form, setForm] = useState<FormState>(() => toForm(player));

  // Sync form from the latest player prop whenever the dialog opens so a
  // second open after a save always shows the freshly-fetched values.
  useEffect(() => {
    if (open) setForm(toForm(player));
  }, [open, player]);

  const update = (key: keyof FormState, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload: PlayerUpdate = {
      alias: form.alias.trim(),
      position: form.position,
      ageGroup: form.ageGroup,
      heightCm: Number(form.heightCm),
      weightKg: Number(form.weightKg),
      wingspanCm: Number(form.wingspanCm),
      verticalLeapCm: Number(form.verticalLeapCm),
      graduationYear: Number(form.graduationYear),
      bio: form.bio.trim(),
      location: form.location.trim() || null,
      avatarUrl: form.avatarUrl.trim() || null,
    };

    updatePlayer.mutate(
      { id: player.id, data: payload },
      {
        onSuccess: () => {
          toast({ title: "Profile updated" });
          queryClient.invalidateQueries({
            queryKey: getGetPlayerQueryKey(player.id),
          });
          onOpenChange(false);
        },
        onError: () => {
          toast({
            title: "Failed to update profile",
            description: "Please check the fields and try again.",
            variant: "destructive",
          });
        },
      },
    );
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) setForm(toForm(player));
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-xl uppercase tracking-tight">
            Edit Profile
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-2">
          {/* Identity */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2 w-full">
              Identity &amp; Position
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 sm:col-span-2">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Alias / Handle *
                </Label>
                <Input
                  value={form.alias}
                  onChange={(e) => update("alias", e.target.value)}
                  required
                  className="bg-background"
                  placeholder="e.g. Flash"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Position *
                </Label>
                <Select
                  value={form.position}
                  onValueChange={(v) => update("position", v)}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select position" />
                  </SelectTrigger>
                  <SelectContent>
                    {POSITIONS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Age Group *
                </Label>
                <Select
                  value={form.ageGroup}
                  onValueChange={(v) => update("ageGroup", v)}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="Select age group" />
                  </SelectTrigger>
                  <SelectContent>
                    {AGE_GROUPS.map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Graduation Year *
                </Label>
                <Input
                  type="number"
                  value={form.graduationYear}
                  onChange={(e) => update("graduationYear", e.target.value)}
                  required
                  className="bg-background"
                  placeholder="2029"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Location
                </Label>
                <Input
                  value={form.location}
                  onChange={(e) => update("location", e.target.value)}
                  className="bg-background"
                  placeholder="City, State"
                />
              </div>
              <div className="sm:col-span-2">
                <PhotoUpload
                  value={form.avatarUrl}
                  onChange={(v) => update("avatarUrl", v)}
                  alias={form.alias}
                />
              </div>
            </div>
          </fieldset>

          {/* Anthropometrics */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2 w-full">
              Anthropometrics
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Height (cm) *
                </Label>
                <Input
                  type="number"
                  value={form.heightCm}
                  onChange={(e) => update("heightCm", e.target.value)}
                  required
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Weight (kg) *
                </Label>
                <Input
                  type="number"
                  value={form.weightKg}
                  onChange={(e) => update("weightKg", e.target.value)}
                  required
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Wingspan (cm) *
                </Label>
                <Input
                  type="number"
                  value={form.wingspanCm}
                  onChange={(e) => update("wingspanCm", e.target.value)}
                  required
                  className="bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                  Vertical (cm) *
                </Label>
                <Input
                  type="number"
                  value={form.verticalLeapCm}
                  onChange={(e) => update("verticalLeapCm", e.target.value)}
                  required
                  className="bg-background"
                />
              </div>
            </div>
          </fieldset>

          {/* Bio */}
          <fieldset className="space-y-4">
            <legend className="text-xs font-bold uppercase tracking-widest text-muted-foreground border-b border-border pb-2 w-full">
              Scouting Description
            </legend>
            <div className="space-y-2">
              <Label className="text-xs uppercase tracking-widest text-muted-foreground">
                Bio *
              </Label>
              <Textarea
                value={form.bio}
                onChange={(e) => update("bio", e.target.value)}
                required
                rows={4}
                className="bg-background resize-none"
                placeholder="Playing style, strengths, achievements..."
              />
            </div>
          </fieldset>

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              className="font-display uppercase tracking-widest"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!valid || updatePlayer.isPending}
              className="font-display uppercase tracking-widest"
            >
              {updatePlayer.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
