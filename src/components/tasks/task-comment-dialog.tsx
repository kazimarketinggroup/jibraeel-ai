"use client";

import { MessageSquare, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { AttachmentChip, CommentComposer } from "./comment-composer";
import { useAddComment, useDeleteComment, useTaskComments } from "@/hooks/use-comments";
import { useRole } from "@/hooks/use-role";
import { memberById, memberName } from "@/lib/lookups";
import type { Task } from "@/lib/types";
import { relativeTime } from "@/lib/format";

/**
 * Per-task discussion. Everyone who can see the task can comment —
 * including people who can't edit it.
 */
export function TaskCommentDialog({
  task,
  open,
  onOpenChange,
}: {
  task: Task | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { currentUser, isAdmin } = useRole();
  const { data: comments, isLoading } = useTaskComments(task?.id ?? "");
  const addComment = useAddComment();
  const removeComment = useDeleteComment();

  if (!task) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6">
            <MessageSquare className="h-4 w-4 shrink-0" />
            <span className="truncate">{task.title}</span>
          </DialogTitle>
          <DialogDescription>
            Assigned to {memberName(task.assigneeIds[0])} by {memberName(task.assignedById)}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[340px] space-y-5 overflow-y-auto pr-1">
          {isLoading ? (
            Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-14" />)
          ) : !comments?.length ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No comments yet — start the conversation.
            </p>
          ) : (
            comments.map((c) => {
              const author = memberById(c.authorId);
              const canDelete = isAdmin || c.authorId === currentUser.id;
              return (
                <div key={c.id} className="group flex gap-3">
                  <MemberAvatar
                    member={{ name: memberName(c.authorId), avatarUrl: author?.avatarUrl }}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{memberName(c.authorId)}</span>
                      <span className="text-xs text-muted-foreground">
                        {relativeTime(c.createdAt)}
                      </span>
                      {canDelete && (
                        <button
                          onClick={() => removeComment.mutate(c.id)}
                          aria-label="Delete comment"
                          className="ml-auto rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-destructive group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {c.body && (
                      <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/90">{c.body}</p>
                    )}
                    {!!c.attachments?.length && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {c.attachments.map((a) => (
                          <AttachmentChip key={a.id} attachment={a} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="border-t pt-4">
          <CommentComposer
            pending={addComment.isPending}
            placeholder="Add a comment, file, or link…"
            onSubmit={(body, attachments) =>
              addComment.mutate({
                authorId: currentUser.id,
                body,
                taskId: task.id,
                attachments: attachments.length ? attachments : undefined,
              })
            }
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
