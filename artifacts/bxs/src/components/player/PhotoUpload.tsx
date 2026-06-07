import { useRef } from "react";
import { useUpload } from "@workspace/object-storage-web";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { resolvePlayerPhoto, initialsAvatar } from "@/lib/photo";
import { Upload, Loader2, X } from "lucide-react";

const MAX_BYTES = 8 * 1024 * 1024;

type PhotoUploadProps = {
  value: string;
  onChange: (value: string) => void;
  alias: string;
  label?: string;
};

export function PhotoUpload({ value, onChange, alias, label = "Player Photo" }: PhotoUploadProps) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const { uploadFile, isUploading } = useUpload({
    onSuccess: res => {
      onChange(res.objectPath);
      toast({ title: "Photo uploaded" });
    },
    onError: () => toast({ title: "Upload failed", description: "Please try again.", variant: "destructive" }),
  });

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Please choose an image file", variant: "destructive" });
      return;
    }
    if (file.size > MAX_BYTES) {
      toast({ title: "Image too large", description: "Maximum size is 8 MB.", variant: "destructive" });
      return;
    }
    void uploadFile(file);
  };

  const preview = resolvePlayerPhoto(value, alias, 200);

  return (
    <div className="space-y-3">
      <Label className="text-xs uppercase tracking-widest text-muted-foreground">{label}</Label>
      <div className="flex items-center gap-4">
        <img
          src={preview}
          alt="Preview"
          className="h-20 w-20 rounded-md object-cover object-top border border-border bg-muted shrink-0"
          onError={e => {
            const fallback = initialsAvatar(alias, 200);
            if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            className="font-display uppercase tracking-widest text-xs gap-1.5"
          >
            {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {isUploading ? "Uploading..." : "Upload Photo"}
          </Button>
          {value.trim() && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange("")}
              className="font-display uppercase tracking-widest text-xs gap-1.5 text-muted-foreground"
            >
              <X className="h-4 w-4" /> Remove
            </Button>
          )}
        </div>
      </div>
      <Input
        value={value}
        onChange={e => onChange(e.target.value)}
        className="bg-background"
        placeholder="…or paste an image URL"
      />
    </div>
  );
}
