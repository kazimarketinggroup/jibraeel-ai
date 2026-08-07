"use client";

import { useEffect, useRef, useState } from "react";
import { MessagesSquare, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { NewChatDialog } from "@/components/chat/new-chat-dialog";
import { MessageComposer } from "@/components/chat/message-composer";
import { AttachmentBubble, VoiceBubble } from "@/components/chat/attachment-bubble";
import {
  useConversations,
  useMessages,
  useSendMessage,
  useMarkRead,
  useRealtimeMessages,
  useRealtimeConversationList,
  notifyRecipients,
} from "@/hooks/use-chat";
import { useTeam } from "@/hooks/use-team";
import { useRole } from "@/hooks/use-role";
import { memberById, memberName } from "@/lib/lookups";
import { linkify } from "@/lib/linkify";
import type { ChatMessage, Conversation } from "@/lib/types";
import { cn } from "@/lib/utils";

const isVoice = (m: ChatMessage) =>
  m.attachmentType === "file" && !!m.attachmentName?.toLowerCase().endsWith(".webm");

export default function ChatPage() {
  const { currentUser } = useRole();
  useTeam(); // primes member name/avatar lookups
  const { data: conversations, isLoading } = useConversations();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [newChatOpen, setNewChatOpen] = useState(false);

  useRealtimeConversationList();

  const active = conversations?.find((c) => c.id === activeId) ?? null;

  // Pick the first conversation once, on load.
  useEffect(() => {
    if (!activeId && conversations && conversations.length > 0) {
      setActiveId(conversations[0].id);
    }
  }, [conversations, activeId]);

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight">Chat</h1>
          <p className="text-sm text-muted-foreground">Message your team in real time.</p>
        </div>
        <Button onClick={() => setNewChatOpen(true)}>
          <Plus className="h-4 w-4" /> New chat
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden rounded-2xl border bg-card">
        {/* Conversation list */}
        <div className="flex w-72 shrink-0 flex-col border-r">
          <div className="border-b px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Conversations
          </div>
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="space-y-2 p-3">
                {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
              </div>
            ) : !conversations || conversations.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No conversations yet. Start one with “New chat”.
              </div>
            ) : (
              conversations.map((c) => (
                <ConversationRow
                  key={c.id}
                  conversation={c}
                  meId={currentUser.id}
                  active={c.id === activeId}
                  onClick={() => setActiveId(c.id)}
                />
              ))
            )}
          </div>
        </div>

        {/* Thread */}
        {active ? (
          <Thread key={active.id} conversation={active} meId={currentUser.id} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
            <MessagesSquare className="h-10 w-10" />
            <p className="text-sm">Select a conversation, or start a new one.</p>
          </div>
        )}
      </div>

      <NewChatDialog open={newChatOpen} onOpenChange={setNewChatOpen} onOpened={setActiveId} />
    </div>
  );
}

// ---- conversation display helpers -----------------------------------------

function conversationTitle(c: Conversation, meId: string): string {
  if (c.type === "group") return c.name ?? "Group";
  const other = c.members.find((m) => m.profileId !== meId);
  return other ? memberName(other.profileId) : "Direct message";
}

// The other person's profile picture in a direct chat (falls back to initials).
function directOtherAvatar(c: Conversation, meId: string): string | undefined {
  const other = c.members.find((m) => m.profileId !== meId);
  return other ? memberById(other.profileId)?.avatarUrl : undefined;
}

function ConversationRow({
  conversation: c,
  meId,
  active,
  onClick,
}: {
  conversation: Conversation;
  meId: string;
  active: boolean;
  onClick: () => void;
}) {
  const title = conversationTitle(c, meId);
  const last = c.lastMessage;
  const preview =
    last?.content ??
    (last?.attachmentUrl ? (isVoice(last) ? "🎤 Voice message" : "📎 Attachment") : "No messages yet");
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 border-b px-4 py-3 text-left transition-colors",
        active ? "bg-accent" : "hover:bg-accent/40"
      )}
    >
      {c.type === "group" ? (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary">
          <Users className="h-4 w-4 text-muted-foreground" />
        </span>
      ) : (
        <MemberAvatar member={{ name: title, avatarUrl: directOtherAvatar(c, meId) }} size="sm" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
        <p className="truncate text-xs text-muted-foreground">{preview}</p>
      </div>
      {c.unread > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-brand-foreground">
          {c.unread}
        </span>
      )}
    </button>
  );
}

// ---- thread ---------------------------------------------------------------

function Thread({ conversation: c, meId }: { conversation: Conversation; meId: string }) {
  const { data: messages, isLoading } = useMessages(c.id);
  const send = useSendMessage();
  const markRead = useMarkRead();
  const { organization } = useRole();
  useRealtimeMessages(c.id);

  const bottomRef = useRef<HTMLDivElement>(null);
  const isGroup = c.type === "group";
  const title = conversationTitle(c, meId);

  // Mark read on open and whenever new messages arrive.
  useEffect(() => {
    markRead.mutate(c.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id, messages?.length]);

  // Auto-scroll to the newest message.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages?.length]);

  function handleSend(payload: {
    content?: string;
    attachment?: { url: string; type: "image" | "video" | "pdf" | "file"; name: string; size: number };
  }) {
    send.mutate(
      { conversationId: c.id, content: payload.content, attachment: payload.attachment },
      {
        onSuccess: () => {
          const recipients = c.members
            .filter((m) => m.profileId !== meId)
            .map((m) => m.profileId);
          void notifyRecipients({
            conversationId: c.id,
            recipientIds: recipients,
            senderName: memberName(meId),
            preview: payload.content || "Sent an attachment",
          });
        },
        onError: (e) => toast.error(e instanceof Error ? e.message : "Message failed"),
      }
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      {/* header */}
      <div className="flex items-center gap-3 border-b px-5 py-3">
        {isGroup ? (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary">
            <Users className="h-4 w-4 text-muted-foreground" />
          </span>
        ) : (
          <MemberAvatar member={{ name: title, avatarUrl: directOtherAvatar(c, meId) }} size="sm" />
        )}
        <div>
          <p className="font-medium">{title}</p>
          {isGroup && <p className="text-xs text-muted-foreground">{c.members.length} members</p>}
        </div>
      </div>

      {/* messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-2/3" />)}
          </div>
        ) : messages && messages.length > 0 ? (
          messages.map((m) => {
            const mine = m.senderId === meId;
            const sender = m.senderId ? memberById(m.senderId) : undefined;
            return (
              <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div className={cn("flex max-w-[75%] gap-2", mine && "flex-row-reverse")}>
                  {!mine && isGroup && (
                    <MemberAvatar
                      member={{ name: sender?.name ?? "?", avatarUrl: sender?.avatarUrl }}
                      size="sm"
                    />
                  )}
                  <div>
                    {!mine && isGroup && (
                      <p className="mb-0.5 text-xs font-medium text-muted-foreground">
                        {sender?.name ?? "Unknown"}
                      </p>
                    )}
                    <div className="space-y-1.5">
                      {/* attachment (image/video/pdf/file) or voice note */}
                      {m.attachmentUrl &&
                        (isVoice(m) ? (
                          <VoiceBubble message={m} />
                        ) : (
                          <AttachmentBubble message={m} mine={mine} />
                        ))}
                      {/* text bubble, only when there's text */}
                      {m.content && (
                        <div
                          className={cn(
                            "inline-block rounded-2xl px-3.5 py-2 text-sm",
                            mine
                              ? "rounded-br-sm bg-foreground text-background"
                              : "rounded-bl-sm bg-secondary text-foreground"
                          )}
                        >
                          <p className="whitespace-pre-wrap break-words">{linkify(m.content)}</p>
                        </div>
                      )}
                    </div>
                    <p className={cn("mt-1 text-[10px] text-muted-foreground", mine && "text-right")}>
                      {new Date(m.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No messages yet. Say hello 👋
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      {/* input */}
      <MessageComposer
        conversationId={c.id}
        orgId={organization?.id ?? ""}
        onSend={handleSend}
        disabled={send.isPending}
      />
    </div>
  );
}
