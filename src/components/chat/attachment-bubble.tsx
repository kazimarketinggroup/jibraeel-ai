"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Loader2, Play } from "lucide-react";
import { signedAttachmentUrl } from "@/hooks/use-chat";
import type { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";

function humanSize(bytes?: number): string {
  if (!bytes) return "";
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

/** Renders a message's attachment, resolving the stored path to a signed URL. */
export function AttachmentBubble({ message, mine }: { message: ChatMessage; mine: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState(false);
  const path = message.attachmentUrl;

  useEffect(() => {
    let active = true;
    if (path) {
      signedAttachmentUrl(path).then((u) => active && setUrl(u));
    }
    return () => {
      active = false;
    };
  }, [path]);

  if (!path) return null;
  const kind = message.attachmentType;
  const name = message.attachmentName ?? "attachment";
  const size = humanSize(message.attachmentSize);

  if (!url) {
    return (
      <div className="flex h-24 w-56 items-center justify-center rounded-xl bg-black/5">
        <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (kind === "image") {
    return (
      <>
        <button onClick={() => setLightbox(true)} className="block overflow-hidden rounded-xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={name} className="max-h-64 max-w-[300px] object-cover" />
        </button>
        {lightbox && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
            onClick={() => setLightbox(false)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={name} className="max-h-full max-w-full rounded-lg" />
          </div>
        )}
      </>
    );
  }

  if (kind === "video") {
    return (
      <video controls src={url} className="max-h-64 max-w-[320px] rounded-xl" preload="metadata">
        <track kind="captions" />
      </video>
    );
  }

  // pdf + generic file → a card with download.
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      download={name}
      className={cn(
        "flex w-64 items-center gap-3 rounded-xl border p-3 transition-colors",
        mine ? "border-background/20 bg-background/10 hover:bg-background/20" : "bg-card hover:bg-accent/40"
      )}
    >
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
          kind === "pdf" ? "bg-danger/10 text-danger" : "bg-secondary text-muted-foreground"
        )}
      >
        {kind === "pdf" ? <FileText className="h-5 w-5" /> : <Download className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="text-xs opacity-70">
          {kind === "pdf" ? "PDF" : "File"} · {size}
        </p>
      </div>
    </a>
  );
}

/** Inline player for a voice message (an audio attachment). */
export function VoiceBubble({ message }: { message: ChatMessage }) {
  const [url, setUrl] = useState<string | null>(null);
  const path = message.attachmentUrl;

  useEffect(() => {
    let active = true;
    if (path) signedAttachmentUrl(path).then((u) => active && setUrl(u));
    return () => {
      active = false;
    };
  }, [path]);

  if (!url) {
    return (
      <div className="flex h-10 w-48 items-center gap-2 rounded-full bg-black/5 px-3">
        <Play className="h-4 w-4 text-muted-foreground" />
        <span className="text-xs text-muted-foreground">Loading voice…</span>
      </div>
    );
  }
  return <audio controls src={url} className="h-10 w-56" preload="metadata" />;
}
