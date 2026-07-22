"use client";

import { useState } from "react";
import { MessageSquare, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { MemberAvatar } from "./avatar-stack";
import { relativeTime } from "@/lib/format";
import { memberName } from "@/lib/lookups";
import { useRole } from "@/hooks/use-role";
import {
  useAddComment,
  useDeleteComment,
  useProjectComments,
  useTaskComments,
} from "@/hooks/use-comments";

/**
 * Threaded comments. Everyone on a project (members + admins) can post;
 * you can delete your own comment, and admins can delete any.
 */
export function CommentThread({
  projectId,
  taskId,
  placeholder = "Write a comment…",
}: {
  projectId?: string;
  taskId?: string;
  placeholder?: string;
}) {
  const { currentUser, isAdmin } = useRole();
  const projectQuery = useProjectComments(projectId ?? "");
  const taskQuery = useTaskComments(taskId ?? "");
  const query = projectId ? projectQuery : taskQuery;

  const addComment = useAddComment();
  const removeComment = useDeleteComment();
  const [draft, setDraft] = useState("");

  const comments = query.data ?? [];

  function submit() {
    const body = draft.trim();
    if (!body) return;
    addComment.mutate(
      { authorId: currentUser.id, body, projectId, taskId },
      { onSuccess: () => setDraft("") }
    );
  }

  return (
    <div className="space-y-6">
      {query.isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="flex flex-col items-center py-8 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary">
            <MessageSquare className="h-5 w-5 text-muted-foreground" />
          </div>
          <p className="mt-3 text-sm font-medium">No comments yet</p>
          <p className="text-sm text-muted-foreground">Start the conversation below.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {comments.map((c) => {
            const canDelete = isAdmin || c.authorId === currentUser.id;
            return (
              <div key={c.id} className="group flex gap-3">
                <MemberAvatar member={{ name: memberName(c.authorId) }} size="sm" />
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
                        className="ml-auto rounded-md p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-destructive group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-foreground/90">{c.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex gap-3 border-t pt-5">
        <MemberAvatar member={{ name: currentUser.name }} size="sm" />
        <div className="flex-1 space-y-2">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={placeholder}
            className="min-h-[72px]"
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter") submit();
            }}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">⌘/Ctrl + Enter to post</span>
            <Button size="sm" onClick={submit} disabled={!draft.trim() || addComment.isPending}>
              <Send className="h-3.5 w-3.5" />
              Comment
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
