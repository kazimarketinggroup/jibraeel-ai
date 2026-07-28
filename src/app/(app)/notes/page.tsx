"use client";

import { useState } from "react";
import { NotebookPen, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNotes, useCreateNote, useUpdateNote, useDeleteNote } from "@/hooks/use-notes";
import type { Note } from "@/lib/types";
import { dateLabel } from "@/lib/format";

export default function NotesPage() {
  const { data: notes, isLoading } = useNotes();
  const create = useCreateNote();
  const update = useUpdateNote();
  const del = useDeleteNote();

  // undefined = dialog closed; null = creating; Note = editing.
  const [editing, setEditing] = useState<Note | null | undefined>(undefined);
  const [removeTarget, setRemoveTarget] = useState<Note | null>(null);

  function save(values: { title: string; body?: string }) {
    if (editing) {
      update.mutate(
        { id: editing.id, patch: values },
        {
          onSuccess: () => {
            toast.success("Note updated");
            setEditing(undefined);
          },
        }
      );
    } else {
      create.mutate(values, {
        onSuccess: () => {
          toast.success("Note created");
          setEditing(undefined);
        },
      });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notes"
        subtitle="Shared notes for you and your team."
        action={
          <Button onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4" /> New note
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      ) : !notes || notes.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={NotebookPen}
            title="No notes yet"
            description="Jot down anything your team should see — meeting notes, reminders, decisions."
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((n) => (
            <Card key={n.id} className="group flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{n.title}</h3>
                <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <Button variant="ghost" size="icon-sm" onClick={() => setEditing(n)} aria-label="Edit note">
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setRemoveTarget(n)}
                    aria-label="Delete note"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-danger" />
                  </Button>
                </div>
              </div>
              {n.body && (
                <p className="mt-2 flex-1 whitespace-pre-wrap text-sm text-muted-foreground">{n.body}</p>
              )}
              <p className="mt-4 text-xs text-muted-foreground">Updated {dateLabel(n.updatedAt)}</p>
            </Card>
          ))}
        </div>
      )}

      {editing !== undefined && (
        <NoteDialog
          // Remount per target so the form starts from the right values.
          key={editing?.id ?? "new"}
          note={editing}
          onClose={() => setEditing(undefined)}
          onSave={save}
          busy={create.isPending || update.isPending}
        />
      )}

      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(v) => !v && setRemoveTarget(null)}
        title="Delete note?"
        description={`"${removeTarget?.title}" will be permanently removed.`}
        confirmLabel="Delete"
        onConfirm={() =>
          removeTarget &&
          del.mutate(removeTarget.id, { onSuccess: () => toast.success("Note deleted") })
        }
      />
    </div>
  );
}

function NoteDialog({
  note,
  onClose,
  onSave,
  busy,
}: {
  note: Note | null;
  onClose: () => void;
  onSave: (values: { title: string; body?: string }) => void;
  busy: boolean;
}) {
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{note ? "Edit note" : "New note"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="note-title">Title</Label>
            <Input
              id="note-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Meeting notes"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="note-body">Note</Label>
            <Textarea
              id="note-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="What do you want to remember?"
              rows={6}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={busy || title.trim().length < 1}
            onClick={() => onSave({ title: title.trim(), body: body.trim() || undefined })}
          >
            {note ? "Save changes" : "Create note"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
