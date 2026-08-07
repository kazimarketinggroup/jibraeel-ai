"use client";

import { useRef, useState } from "react";
import { Loader2, Mic, Paperclip, Send, Square, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { attachmentKind, uploadAttachment } from "@/hooks/use-chat";
import { cn } from "@/lib/utils";

// Client-side guards (server/storage policy is the real boundary).
const MAX_IMAGE_PDF = 10 * 1024 * 1024; // 10MB
const MAX_VIDEO = 50 * 1024 * 1024; // 50MB
const MAX_AUDIO = 15 * 1024 * 1024; // voice notes
const BLOCKED_EXT = [".exe", ".sh", ".bat", ".cmd", ".msi", ".com", ".scr"];

type Pending = { url: string; type: "image" | "video" | "pdf" | "file"; name: string; size: number };

export function MessageComposer({
  conversationId,
  orgId,
  onSend,
  disabled,
}: {
  conversationId: string;
  orgId: string;
  onSend: (payload: { content?: string; attachment?: Pending }) => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [pending, setPending] = useState<Pending | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [recording, setRecording] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  function validate(file: File): string | null {
    const lower = file.name.toLowerCase();
    if (BLOCKED_EXT.some((e) => lower.endsWith(e))) return "That file type isn't allowed.";
    const kind = attachmentKind(file);
    const cap = kind === "video" ? MAX_VIDEO : MAX_IMAGE_PDF;
    if (file.size > cap) {
      return `${kind === "video" ? "Videos" : "Files"} must be under ${Math.round(cap / 1024 / 1024)}MB.`;
    }
    return null;
  }

  async function doUpload(file: File) {
    const err = validate(file);
    if (err) {
      toast.error(err);
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const att = await uploadAttachment({
        conversationId,
        orgId,
        file,
        onProgress: setProgress,
      });
      setPending(att);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  function submit() {
    const content = text.trim();
    if (!content && !pending) return;
    onSend({ content: content || undefined, attachment: pending ?? undefined });
    setText("");
    setPending(null);
  }

  // ---- voice recording ----------------------------------------------------
  async function toggleRecording() {
    if (recording) {
      recorder.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (e) => e.data.size > 0 && chunks.current.push(e.data);
      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunks.current, { type: "audio/webm" });
        if (blob.size > MAX_AUDIO) {
          toast.error("Voice message is too long.");
          return;
        }
        const file = new File([blob], `voice-${Date.now()}.webm`, { type: "audio/webm" });
        setUploading(true);
        try {
          const att = await uploadAttachment({ conversationId, orgId, file });
          // Send voice immediately as its own message.
          onSend({ attachment: { ...att, type: "file" } });
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Voice upload failed");
        } finally {
          setUploading(false);
        }
      };
      mr.start();
      recorder.current = mr;
      setRecording(true);
      mr.addEventListener("stop", () => setRecording(false));
    } catch {
      toast.error("Couldn't access the microphone.");
    }
  }

  return (
    <div
      className={cn("border-t p-3", dragOver && "bg-brand/5")}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const f = e.dataTransfer.files?.[0];
        if (f) void doUpload(f);
      }}
    >
      {/* pending attachment / progress */}
      {(pending || uploading) && (
        <div className="mb-2 flex items-center gap-2 rounded-xl border bg-secondary/40 px-3 py-2 text-sm">
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span className="text-muted-foreground">Uploading… {progress}%</span>
            </>
          ) : (
            <>
              <Paperclip className="h-4 w-4 text-muted-foreground" />
              <span className="flex-1 truncate">{pending?.name}</span>
              <button onClick={() => setPending(null)} aria-label="Remove attachment">
                <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
              </button>
            </>
          )}
        </div>
      )}

      <div className="flex items-end gap-2">
        <input
          ref={fileInput}
          type="file"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void doUpload(f);
            e.target.value = "";
          }}
        />
        <Button
          variant="ghost"
          size="icon"
          disabled={disabled || uploading}
          onClick={() => fileInput.current?.click()}
          aria-label="Attach file"
        >
          <Paperclip className="h-4 w-4" />
        </Button>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          placeholder={recording ? "Recording…" : "Type a message…"}
          rows={1}
          disabled={disabled || recording}
          className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />

        <Button
          variant={recording ? "destructive" : "ghost"}
          size="icon"
          disabled={disabled || uploading}
          onClick={toggleRecording}
          aria-label={recording ? "Stop recording" : "Record voice message"}
        >
          {recording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>

        <Button
          size="icon"
          disabled={disabled || uploading || (!text.trim() && !pending)}
          onClick={submit}
          aria-label="Send"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
