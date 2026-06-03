import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useGetCoachInvitation, useAcceptCoachInvitation, getGetCoachInvitationQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Activity, CheckCircle, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function CoachInviteAccept() {
  const params = useParams();
  const token = params.token || "";
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const { data: invitation, isLoading, error } = useGetCoachInvitation(token, { query: { enabled: !!token, queryKey: getGetCoachInvitationQueryKey(token), retry: false } });
  const acceptInvite = useAcceptCoachInvitation();

  const [formData, setFormData] = useState({
    name: "",
    certification: "",
    organization: "",
    bio: "",
    avatarUrl: ""
  });

  // Pre-fill name once the invitation loads
  useEffect(() => {
    if (invitation?.name) {
      setFormData(prev => (prev.name ? prev : { ...prev, name: invitation.name || "" }));
    }
  }, [invitation?.name]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    acceptInvite.mutate({
      token,
      data: {
        name: formData.name,
        certification: formData.certification || undefined,
        organization: formData.organization || undefined,
        bio: formData.bio || undefined,
        avatarUrl: formData.avatarUrl || undefined
      }
    }, {
      onSuccess: () => {
        toast({ title: "Profile completed successfully! Welcome to BXSelect." });
        setLocation("/roster");
      },
      onError: () => {
        toast({ title: "Failed to complete profile", variant: "destructive" });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <Card className="w-full max-w-lg bg-card border-card-border">
          <CardHeader className="text-center pb-2">
            <Skeleton className="h-12 w-12 rounded-full mx-auto mb-4" />
            <Skeleton className="h-8 w-3/4 mx-auto" />
            <Skeleton className="h-4 w-1/2 mx-auto mt-2" />
          </CardHeader>
          <CardContent className="space-y-4 pt-6">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full mt-4" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !invitation) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-card border-card-border text-center py-8">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-6">
            <Activity className="h-8 w-8 text-destructive" />
          </div>
          <CardTitle className="font-display text-2xl uppercase tracking-tight mb-2">Invalid Invitation</CardTitle>
          <CardDescription className="text-base px-6">
            This invitation link is invalid, expired, or has already been used. Please contact the administrator for a new link.
          </CardDescription>
        </Card>
      </div>
    );
  }

  if (invitation.status !== 'pending') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-card border-card-border text-center py-8">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="font-display text-2xl uppercase tracking-tight mb-2">Invitation Processed</CardTitle>
          <CardDescription className="text-base px-6 mb-6">
            This invitation has already been accepted. Your coach profile is active in the BXSelect ecosystem.
          </CardDescription>
          <Button onClick={() => setLocation("/roster")} className="font-display uppercase tracking-widest">
            Enter Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-full mb-2">
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-3xl md:text-5xl font-display font-black uppercase tracking-tight text-foreground">
            Complete Your Profile
          </h1>
          <p className="text-muted-foreground">
            You've been invited to join the BXSelect coach network using <span className="font-bold text-foreground">{invitation.email}</span>
          </p>
        </div>

        <Card className="bg-card border-card-border shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50"></div>
          <CardContent className="p-6 md:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-xs uppercase tracking-widest text-muted-foreground">Full Name *</Label>
                  <Input 
                    id="name" 
                    required 
                    value={formData.name} 
                    onChange={e => setFormData({...formData, name: e.target.value})} 
                    className="bg-background h-12 text-lg" 
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="cert" className="text-xs uppercase tracking-widest text-muted-foreground">Certifications (Optional)</Label>
                    <Input 
                      id="cert" 
                      value={formData.certification} 
                      onChange={e => setFormData({...formData, certification: e.target.value})} 
                      className="bg-background" 
                      placeholder="e.g. FIBA Level 1"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="org" className="text-xs uppercase tracking-widest text-muted-foreground">Organization (Optional)</Label>
                    <Input 
                      id="org" 
                      value={formData.organization} 
                      onChange={e => setFormData({...formData, organization: e.target.value})} 
                      className="bg-background" 
                      placeholder="e.g. AAU / High School"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bio" className="text-xs uppercase tracking-widest text-muted-foreground">Professional Bio (Optional)</Label>
                  <Textarea 
                    id="bio" 
                    value={formData.bio} 
                    onChange={e => setFormData({...formData, bio: e.target.value})} 
                    className="bg-background resize-none min-h-[100px]" 
                    placeholder="Brief overview of your coaching experience and philosophy..."
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="avatar" className="text-xs uppercase tracking-widest text-muted-foreground">Avatar URL (Optional)</Label>
                  <Input 
                    id="avatar" 
                    type="url"
                    value={formData.avatarUrl} 
                    onChange={e => setFormData({...formData, avatarUrl: e.target.value})} 
                    className="bg-background" 
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="pt-6 border-t border-border">
                <Button 
                  type="submit" 
                  className="w-full h-14 font-display text-lg uppercase tracking-widest shadow-lg"
                  disabled={acceptInvite.isPending || !formData.name}
                >
                  {acceptInvite.isPending ? "Finalizing Profile..." : "Join Ecosystem"}
                </Button>
                <p className="text-center text-xs text-muted-foreground mt-4">
                  By joining, you agree to our privacy-first scouting guidelines.
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
