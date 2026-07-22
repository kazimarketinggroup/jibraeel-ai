"use client";

import { useRef, useState } from "react";
import { FileText, ImageIcon, Link2, Paperclip, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import type { Attachment } from "@/lib/types";
import { useRole } from "@/hooks/use-role";
import { cn } from "@/lib/utils";

function uid() {
  return `at_${Math.random().toString(36).slice(2, 9)}`;
}

function formatSize(bytes?: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Comment box with file + link attachments. */
export function CommentComposer({
  onSubmit,
  pending,
  placeholder = "Write a comment…",
}: {
  onSubmit: (body: string, attachments: Attachment[]) => void;
  pending?: boolean;
  placeholder?: string;
}) {
  const { currentUser } = useRole();
  const fileRef = useRef<HTMLInputElement>(null);
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkName, setLinkName] = useState("");
  const [dragging, setDragging] = useState(false);

  function addFiles(files: FileList | null) {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachments((a) => [
          ...a,
          {
            id: uid(),
            kind: "file",
            name: file.name,
            url: reader.result as string,
            size: file.size,
            mimeType: file.type,
          },
        ]);
      };
      reader.readAsDataURL(file);
    });
  }

  function addLink() {
    const url = linkUrl.trim();
    if (!url) return;
    const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    setAttachments((a) => [
      ...a,
      { id: uid(), kind: "link", name: linkName.trim() || href, url: href },
    ]);
    setLinkUrl("");
    setLinkName("");
    setLinkOpen(false);
  }

  function submit() {
    if (!body.trim() && attachments.length === 0) return;
    onSubmit(body.trim(), attachments);
    setBody("");
    setAttachments([]);
  }

  return (
    <div className="flex gap-3">
      <MemberAvatar member={{ name: currentUser.name, avatarUrl: currentUser.avatarUrl }} size="sm" />
      <div className="flex-1 space-y-2">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            addFiles(e.dataTransfer.files);
          }}
          className={cn(
            "rounded-xl border transition-colors",
            dragging ? "border-foreground bg-accent/40" : "border-input"
          )}
        >
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={dragging ? "Drop files to attach…" : placeholder}
            className="min-h-[76px] border-0 focus-visible:ring-0"
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
            }}
          />

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t p-2.5">
              {attachments.map((a) => (
                <AttachmentChip
                  key={a.id}
                  attachment={a}
                  onRemove={() => setAttachments((list) => list.filter((x) => x.id !== a.id))}
                />
              ))}
            </div>
          )}

          {linkOpen && (
            <div className="space-y-2 border-t p-2.5">
              <Input
                autoFocus
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://example.com"
                onKeyDown={(e) => {
                  if (e.key === "Enter") addLink();
                  if (e.key === "Escape") setLinkOpen(false);
                }}
              />
              <Input
                value={linkName}
                onChange={(e) => setLinkName(e.target.value)}
                placeholder="Label (optional)"
                onKeyDown={(e) => {
                  if (e.key === "Enter") addLink();
                  if (e.key === "Escape") setLinkOpen(false);
                }}
              />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setLinkOpen(false)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={addLink} disabled={!linkUrl.trim()}>
                  Add link
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => fileRef.current?.click()}
              title="Attach a file"
              aria-label="Attach a file"
            >
              <Paperclip className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setLinkOpen((v) => !v)}
              title="Attach a link"
              aria-label="Attach a link"
            >
              <Link2 className="h-4 w-4" />
            </Button>
            <span className="ml-1 hidden text-xs text-muted-foreground sm:inline">
              ⌘/Ctrl + Enter to post
            </span>
          </div>
          <Button
            size="sm"
            onClick={submit}
            disabled={pending || (!body.trim() && attachments.length === 0)}
          >
            <Send className="h-3.5 w-3.5" /> Comment
          </Button>
        </div>

        <input
          ref={fileRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

export function AttachmentChip({
  attachment,
  onRemove,
}: {
  attachment: Attachment;
  onRemove?: () => void;
}) {
  const isImage = attachment.mimeType?.startsWith("image/");
  const Icon = attachment.kind === "link" ? Link2 : isImage ? ImageIcon : FileText;

  const content = (
    <>
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      <span className="max-w-[180px] truncate">{attachment.name}</span>
      {attachment.size ? (
        <span className="text-xs text-muted-foreground">{formatSize(attachment.size)}</span>
      ) : null}
    </>
  );

  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border bg-secondary/50 px-2.5 py-1.5 text-sm">
      {attachment.kind === "link" || !onRemove ? (
        <a
          href={attachment.url}
          target="_blank"
          rel="noreferrer"
          download={attachment.kind === "file" ? attachment.name : undefined}
          className="inline-flex items-center gap-1.5 hover:underline"
        >
          {content}
        </a>
      ) : (
        <span className="inline-flex items-center gap-1.5">{content}</span>
      )}
      {onRemove && (
        <button
          onClick={onRemove}
          aria-label={`Remove ${attachment.name}`}
          className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-destructive"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </span>
  );
}
