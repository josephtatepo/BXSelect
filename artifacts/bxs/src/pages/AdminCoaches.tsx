import { useState } from "react";
import { useListCoaches, useListCoachInvitations, useCreateCoach, useCreateCoachInvitation, getListCoachesQueryKey, getListCoachInvitationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { UserPlus, MailPlus, Copy, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminCoaches() {
  const { data: coaches, isLoading: isLoadingCoaches } = useListCoaches();
  const { data: invitations, isLoading: isLoadingInvites } = useListCoachInvitations();
  
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-2">
          <h1 className="text-4xl font-display font-bold uppercase tracking-tight text-foreground">Coach Pipeline</h1>
          <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider">Manage Coaching Staff & Invitations</p>
        </div>
        <div className="flex gap-2">
          <InviteCoachDialog />
          <CreateCoachDialog />
        </div>
      </div>

      <Tabs defaultValue="coaches" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2 mb-8 bg-card border border-border">
          <TabsTrigger value="coaches" className="font-display uppercase tracking-wider text-xs">Active Coaches</TabsTrigger>
          <TabsTrigger value="invitations" className="font-display uppercase tracking-wider text-xs">Invitations</TabsTrigger>
        </TabsList>
        
        <TabsContent value="coaches" className="space-y-4">
          {isLoadingCoaches ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map(i => <Skeleton key={i} className="h-48 rounded-xl" />)}
            </div>
          ) : coaches?.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl bg-card/50">
              <p className="text-muted-foreground">No active coaches found.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {coaches?.map(coach => (
                <Card key={coach.id} className="bg-card border-card-border overflow-hidden">
                  <div className="h-2 bg-primary w-full"></div>
                  <CardHeader className="pb-2 flex flex-row items-start gap-4">
                    <div className="h-12 w-12 rounded-full overflow-hidden bg-muted flex-shrink-0 border border-border">
                      {coach.avatarUrl ? (
                        <img src={coach.avatarUrl} alt={coach.name} className="w-full h-full object-cover object-top" />
                      ) : (
                        <div className="w-full h-full bg-primary/20 text-primary flex items-center justify-center font-display font-bold text-xl uppercase">
                          {coach.name.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <CardTitle className="font-display uppercase tracking-tight truncate" title={coach.name}>{coach.name}</CardTitle>
                      <div className="text-sm text-muted-foreground truncate" title={coach.email}>{coach.email}</div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-2">
                    <div className="flex flex-wrap gap-2 mt-2">
                      <Badge variant="outline" className={`uppercase text-[10px] ${coach.status === 'active' ? 'text-green-500 border-green-500/30' : 'text-amber-500 border-amber-500/30'}`}>
                        {coach.status}
                      </Badge>
                      {coach.organization && (
                        <Badge variant="secondary" className="uppercase text-[10px]">{coach.organization}</Badge>
                      )}
                      {coach.certification && (
                        <Badge variant="outline" className="border-primary/30 text-primary uppercase text-[10px]">{coach.certification}</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
        
        <TabsContent value="invitations" className="space-y-4">
          {isLoadingInvites ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)}
            </div>
          ) : invitations?.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl bg-card/50">
              <p className="text-muted-foreground">No pending invitations.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {invitations?.map(invite => (
                <Card key={invite.id} className="bg-card border-card-border relative">
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="font-display uppercase tracking-tight text-lg truncate pr-2" title={invite.name || invite.email}>
                          {invite.name || "Unknown Name"}
                        </CardTitle>
                        <div className="text-sm text-muted-foreground truncate" title={invite.email}>{invite.email}</div>
                      </div>
                      <Badge variant="outline" className={`uppercase text-[10px] shrink-0 ${
                        invite.status === 'accepted' ? 'text-green-500 border-green-500/30' : 
                        invite.status === 'revoked' ? 'text-destructive border-destructive/30' : 
                        'text-amber-500 border-amber-500/30'
                      }`}>
                        {invite.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {invite.status === 'pending' && (
                      <div className="mt-4 pt-4 border-t border-border flex items-center justify-between gap-2">
                        <div className="text-xs text-muted-foreground font-mono truncate bg-muted/50 p-2 rounded flex-1">
                          {window.location.origin}/invite/{invite.token}
                        </div>
                        <CopyButton text={`${window.location.origin}/invite/${invite.token}`} />
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: "Link copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button size="icon" variant="outline" onClick={handleCopy} className="shrink-0 h-8 w-8">
      {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
    </Button>
  );
}

function InviteCoachDialog() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createInvite = useCreateCoachInvitation();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createInvite.mutate({ data: { email, name: name || undefined } }, {
      onSuccess: () => {
        toast({ title: "Invitation sent", description: `Invite created for ${email}` });
        queryClient.invalidateQueries({ queryKey: getListCoachInvitationsQueryKey() });
        setOpen(false);
        setEmail("");
        setName("");
      },
      onError: () => {
        toast({ title: "Failed to send invitation", variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="font-display uppercase tracking-widest text-xs h-10">
          <MailPlus className="mr-2 h-4 w-4" /> Send Invite
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight text-2xl">Invite Coach</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-xs uppercase tracking-widest text-muted-foreground">Email Address</Label>
            <Input 
              id="email" 
              type="email" 
              required 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              className="bg-background"
              placeholder="coach@example.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="name" className="text-xs uppercase tracking-widest text-muted-foreground">Name (Optional)</Label>
            <Input 
              id="name" 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="bg-background"
              placeholder="Coach Name"
            />
          </div>
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={createInvite.isPending || !email} className="font-display uppercase tracking-widest">
              {createInvite.isPending ? "Generating..." : "Generate Invite Link"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CreateCoachDialog() {
  const [open, setOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", certification: "", organization: "", bio: "" });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const createCoach = useCreateCoach();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createCoach.mutate({ 
      data: { 
        name: formData.name, 
        email: formData.email,
        certification: formData.certification || undefined,
        organization: formData.organization || undefined,
        bio: formData.bio || undefined
      } 
    }, {
      onSuccess: () => {
        toast({ title: "Coach profile created successfully" });
        queryClient.invalidateQueries({ queryKey: getListCoachesQueryKey() });
        setOpen(false);
        setFormData({ name: "", email: "", certification: "", organization: "", bio: "" });
      },
      onError: () => {
        toast({ title: "Failed to create profile", variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="font-display uppercase tracking-widest text-xs h-10">
          <UserPlus className="mr-2 h-4 w-4" /> Add Directly
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight text-2xl">Create Coach Profile</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 pt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label htmlFor="c-name" className="text-xs uppercase tracking-widest text-muted-foreground">Full Name *</Label>
              <Input id="c-name" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="bg-background" />
            </div>
            <div className="space-y-2 col-span-2">
              <Label htmlFor="c-email" className="text-xs uppercase tracking-widest text-muted-foreground">Email Address *</Label>
              <Input id="c-email" type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="bg-background" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-cert" className="text-xs uppercase tracking-widest text-muted-foreground">Certification</Label>
              <Input id="c-cert" value={formData.certification} onChange={e => setFormData({...formData, certification: e.target.value})} className="bg-background" placeholder="e.g. FIBA Level 1" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-org" className="text-xs uppercase tracking-widest text-muted-foreground">Organization</Label>
              <Input id="c-org" value={formData.organization} onChange={e => setFormData({...formData, organization: e.target.value})} className="bg-background" placeholder="e.g. Elite Hoops" />
            </div>
            <div className="space-y-2 col-span-2">
              <Label htmlFor="c-bio" className="text-xs uppercase tracking-widest text-muted-foreground">Bio</Label>
              <Textarea id="c-bio" value={formData.bio} onChange={e => setFormData({...formData, bio: e.target.value})} className="bg-background resize-none" rows={3} />
            </div>
          </div>
          <div className="pt-4 flex justify-end">
            <Button type="submit" disabled={createCoach.isPending || !formData.name || !formData.email} className="font-display uppercase tracking-widest">
              {createCoach.isPending ? "Creating..." : "Create Profile"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
