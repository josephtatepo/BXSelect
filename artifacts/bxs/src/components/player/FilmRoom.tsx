import { useState } from "react";
import {
  useGetPlayerMedia,
  getGetPlayerMediaQueryKey,
  useGetMediaComments,
  getGetMediaCommentsQueryKey,
  useAddMediaComment,
  useDeleteMediaComment,
  useGetCurrentUser,
  getGetCurrentUserQueryKey,
  PlayerMedia,
  MediaComment,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Play, Clock, CalendarDays, Lock, MessageSquare, Trash2, Send } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { RequestAccessDialog } from "./RequestAccessDialog";
import { useToast } from "@/hooks/use-toast";

function getYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?(?:.*&)?v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function getVimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return m ? m[1] : null;
}

function getEmbedUrl(url: string): string | null {
  const yt = getYouTubeId(url);
  if (yt) return `https://www.youtube.com/embed/${yt}`;
  const vimeo = getVimeoId(url);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo}`;
  return null;
}

function resolveThumbnail(item: PlayerMedia): string | null {
  if (item.thumbnailUrl) return item.thumbnailUrl;
  const yt = getYouTubeId(item.url);
  if (yt) return `https://img.youtube.com/vi/${yt}/hqdefault.jpg`;
  return null;
}

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function CommentThread({
  playerId,
  mediaId,
  currentUserId,
  isAdmin,
}: {
  playerId: number;
  mediaId: number;
  currentUserId: number | null;
  isAdmin: boolean;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");

  const queryKey = getGetMediaCommentsQueryKey(playerId, mediaId);
  const { data: comments, isLoading } = useGetMediaComments(playerId, mediaId, {
    query: { queryKey, retry: false },
  });
  const addComment = useAddMediaComment();
  const deleteComment = useDeleteMediaComment();

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    addComment.mutate(
      { id: playerId, mediaId, data: { body } },
      {
        onSuccess: () => {
          setDraft("");
          refresh();
        },
        onError: () =>
          toast({ title: "Failed to post comment", variant: "destructive" }),
      },
    );
  };

  const handleDelete = (commentId: number) => {
    deleteComment.mutate(
      { id: playerId, mediaId, commentId },
      {
        onSuccess: refresh,
        onError: () =>
          toast({ title: "Failed to delete comment", variant: "destructive" }),
      },
    );
  };

  return (
    <div className="space-y-4 pt-4 border-t border-border">
      <div className="flex items-center gap-2">
        <MessageSquare className="h-4 w-4 text-primary" />
        <h4 className="text-xs font-display font-bold uppercase tracking-widest text-muted-foreground">
          Coach Feedback
        </h4>
        {comments && comments.length > 0 && (
          <span className="text-[10px] font-mono text-muted-foreground/60">
            ({comments.length})
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-4/5" />
        </div>
      ) : !comments || comments.length === 0 ? (
        <p className="text-sm text-muted-foreground/60 italic py-1">
          No feedback yet.
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((c: MediaComment) => (
            <div
              key={c.id}
              className="group relative flex gap-3 rounded-lg bg-background/40 border border-border/50 p-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-[11px] font-bold text-primary truncate max-w-[160px]">
                    {c.authorEmail}
                  </span>
                  <span className="text-[10px] text-muted-foreground/50 font-mono shrink-0">
                    {formatRelativeTime(c.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap break-words">
                  {c.body}
                </p>
              </div>
              {(isAdmin || (currentUserId != null && c.userId === currentUserId)) && (
                <button
                  onClick={() => handleDelete(c.id)}
                  disabled={deleteComment.isPending}
                  className="opacity-0 group-hover:opacity-100 shrink-0 text-muted-foreground/40 hover:text-destructive transition-all self-start mt-0.5"
                  aria-label="Delete comment"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {currentUserId != null && (
        <form onSubmit={handleSubmit} className="flex gap-2 items-end">
          <Textarea
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder="Leave feedback on this clip..."
            rows={2}
            className="bg-background resize-none text-sm flex-1"
            onKeyDown={e => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                handleSubmit(e as unknown as React.FormEvent);
              }
            }}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!draft.trim() || addComment.isPending}
            className="shrink-0 h-9 w-9"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      )}
    </div>
  );
}

export default function FilmRoom({ playerId, playerAlias }: { playerId: number; playerAlias?: string }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data: library, isLoading, error } = useGetPlayerMedia(playerId, {
    query: { enabled: !!playerId, queryKey: getGetPlayerMediaQueryKey(playerId), retry: false },
  });
  const { data: user } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });
  const [activeVideo, setActiveVideo] = useState<PlayerMedia | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="w-full aspect-video rounded-xl" />
        <Skeleton className="h-10 w-full rounded-md" />
      </div>
    );
  }

  if (error || !library) {
    return (
      <div className="h-full flex items-center justify-center flex-col text-muted-foreground py-20">
        <Play className="h-12 w-12 opacity-20 mb-4" />
        <p className="font-display uppercase tracking-wider text-sm">No film available</p>
      </div>
    );
  }

  // Locked teaser for non-scout viewers: reveal that film exists (and how much)
  // behind a blurred film strip + upgrade CTA, without exposing the clips.
  if (library.preview) {
    return (
      <div className="flex flex-col h-full space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-foreground flex items-center">
            <Play className="h-5 w-5 mr-2 text-primary" fill="currentColor" />
            Film Room
          </h2>
        </div>
        <div className="relative rounded-xl overflow-hidden bg-black aspect-video border border-border shadow-2xl shadow-primary/5">
          <div className="absolute inset-0 blur-[8px] opacity-50 bg-[radial-gradient(circle_at_30%_30%,hsl(var(--primary)/0.4),transparent_60%),radial-gradient(circle_at_70%_70%,hsl(var(--primary)/0.25),transparent_55%)]" />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center px-6">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-primary/30 bg-background/80 backdrop-blur-sm">
              <Lock className="h-6 w-6 text-primary" />
            </div>
            <p className="font-display uppercase tracking-wider text-sm text-foreground">
              {library.total > 0
                ? `${library.total} ${library.total === 1 ? "clip" : "clips"} in the film room`
                : "Film room locked"}
            </p>
            <p className="text-sm max-w-sm text-muted-foreground">
              {library.total > 0
                ? "Highlights, full game tape, and drills are reserved for verified coaches, trainers, and agents."
                : "Game tape and highlights unlock for verified coaches, trainers, and agents."}
            </p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="inline-flex items-center rounded-full bg-primary px-5 py-2 text-xs font-bold uppercase tracking-wider text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Request scout access
            </button>
          </div>
        </div>
        <RequestAccessDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          playerId={playerId}
          playerAlias={playerAlias ?? "this player"}
        />
      </div>
    );
  }

  const mediaItems = library.items;

  if (mediaItems.length === 0) {
    return (
      <div className="h-full flex items-center justify-center flex-col text-muted-foreground py-20">
        <Play className="h-12 w-12 opacity-20 mb-4" />
        <p className="font-display uppercase tracking-wider text-sm">No film available</p>
      </div>
    );
  }

  const highlights = mediaItems.filter(m => m.category === 'highlights');
  const fullGames = mediaItems.filter(m => m.category === 'full_game');
  const drills = mediaItems.filter(m => m.category === 'drills');

  const currentVideo = activeVideo || mediaItems[0];
  const embedUrl = getEmbedUrl(currentVideo.url);

  const formatDuration = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const renderPlaylist = (items: PlayerMedia[]) => {
    if (items.length === 0) {
      return <div className="text-sm text-muted-foreground p-4">No content in this category.</div>;
    }

    return (
      <ScrollArea className="h-[300px] pr-4">
        <div className="space-y-2">
          {items.map(item => {
            const thumb = resolveThumbnail(item);
            return (
              <button
                key={item.id}
                onClick={() => setActiveVideo(item)}
                className={`w-full text-left flex gap-4 p-3 rounded-lg transition-all duration-200 ${
                  currentVideo?.id === item.id
                    ? 'bg-primary/10 border-primary/30 border'
                    : 'bg-background/50 hover:bg-muted border border-transparent'
                }`}
              >
                <div className="relative shrink-0 w-24 aspect-video rounded bg-black overflow-hidden group">
                  {thumb ? (
                    <img src={thumb} alt="" className="object-cover w-full h-full opacity-70" />
                  ) : (
                    <div className="w-full h-full bg-muted" />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Play className={`h-6 w-6 ${currentVideo?.id === item.id ? 'text-primary' : 'text-white/70 group-hover:text-white'}`} fill={currentVideo?.id === item.id ? "currentColor" : "none"} />
                  </div>
                </div>
                <div className="flex-1 py-1">
                  <h4 className="font-display font-medium text-sm text-foreground line-clamp-2 leading-tight">{item.title}</h4>
                  <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground uppercase tracking-wider font-mono">
                    {item.durationSeconds > 0 && (
                      <span className="flex items-center"><Clock className="w-3 h-3 mr-1" /> {formatDuration(item.durationSeconds)}</span>
                    )}
                    <span className="flex items-center"><CalendarDays className="w-3 h-3 mr-1" /> {new Date(item.recordedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </ScrollArea>
    );
  };

  const currentUserId = user?.id ?? null;
  const isAdmin = !!user?.isAdmin;

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <h2 className="font-display text-lg font-bold uppercase tracking-wider text-foreground flex items-center">
          <Play className="h-5 w-5 mr-2 text-primary" fill="currentColor" />
          Film Room
        </h2>
      </div>

      {/* Video Player */}
      <div className="rounded-xl overflow-hidden bg-black aspect-video border border-border relative shadow-2xl shadow-primary/5">
        {embedUrl ? (
          <iframe
            key={currentVideo.id}
            src={embedUrl}
            title={currentVideo.title}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            key={currentVideo.id}
            src={currentVideo.url}
            controls
            poster={resolveThumbnail(currentVideo) ?? undefined}
            className="w-full h-full object-contain"
          >
            Your browser does not support the video tag.
          </video>
        )}
      </div>

      <div className="mt-4">
        <h3 className="font-display text-xl font-bold text-foreground">{currentVideo.title}</h3>
        <p className="text-sm text-muted-foreground font-mono mt-1">
          {currentVideo.durationSeconds > 0 && `${formatDuration(currentVideo.durationSeconds)} • `}Recorded {new Date(currentVideo.recordedAt).toLocaleDateString()}
        </p>
      </div>

      {/* Coach Feedback / Comments */}
      <CommentThread
        playerId={playerId}
        mediaId={currentVideo.id}
        currentUserId={currentUserId}
        isAdmin={isAdmin}
      />

      {/* Playlist Tabs */}
      <Tabs defaultValue="highlights" className="w-full">
        <TabsList className="w-full bg-muted/50 p-1 rounded-lg grid grid-cols-3 mb-4">
          <TabsTrigger value="highlights" className="font-display uppercase tracking-wider text-xs rounded-md data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Highlights</TabsTrigger>
          <TabsTrigger value="full_game" className="font-display uppercase tracking-wider text-xs rounded-md data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Full Game</TabsTrigger>
          <TabsTrigger value="drills" className="font-display uppercase tracking-wider text-xs rounded-md data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Drills</TabsTrigger>
        </TabsList>
        <TabsContent value="highlights" className="mt-0">
          {renderPlaylist(highlights)}
        </TabsContent>
        <TabsContent value="full_game" className="mt-0">
          {renderPlaylist(fullGames)}
        </TabsContent>
        <TabsContent value="drills" className="mt-0">
          {renderPlaylist(drills)}
        </TabsContent>
      </Tabs>
    </div>
  );
}
