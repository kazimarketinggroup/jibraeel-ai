"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCheck, MessagesSquare, Plus, Search, Settings, Users } from "lucide-react";
import { toast } from "sonner";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { NewChatDialog } from "@/components/chat/new-chat-dialog";
import { GroupManageDialog } from "@/components/chat/group-manage-dialog";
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
  const [query, setQuery] = useState("");

  useRealtimeConversationList();

  const active = conversations?.find((c) => c.id === activeId) ?? null;

  const filtered = useMemo(() => {
    const list = conversations ?? [];
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter((c) => conversationTitle(c, currentUser.id).toLowerCase().includes(q));
  }, [conversations, query, currentUser.id]);

  // Pick the first conversation once, on load.
  useEffect(() => {
    if (!activeId && conversations && conversations.length > 0) {
      setActiveId(conversations[0].id);
    }
  }, [conversations, activeId]);

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-0 flex-col overflow-hidden rounded-2xl border bg-card shadow-soft">
      <div className="flex min-h-0 flex-1">
        {/* ── Conversation list ─────────────────────────────────── */}
        <aside className="flex w-80 shrink-0 flex-col border-r bg-card">
          <header className="flex items-center justify-between px-4 pb-3 pt-4">
            <h1 className="font-display text-xl font-semibold tracking-tight">Chats</h1>
            <Button size="icon-sm" onClick={() => setNewChatOpen(true)} aria-label="New chat">
              <Plus className="h-4 w-4" />
            </Button>
          </header>

          <div className="px-3 pb-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search chats"
                className="h-9 w-full rounded-full border border-input bg-secondary/40 pl-9 pr-3 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 pb-2 no-scrollbar">
            {isLoading ? (
              <div className="space-y-1 p-1">
                {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
              </div>
            ) : !filtered.length ? (
              <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                {query ? "No chats match." : "No conversations yet — start one above."}
              </div>
            ) : (
              filtered.map((c) => (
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
        </aside>

        {/* ── Thread ────────────────────────────────────────────── */}
        {active ? (
          <Thread
            key={active.id}
            conversation={active}
            meId={currentUser.id}
            onDeleted={() => setActiveId(null)}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary">
              <MessagesSquare className="h-7 w-7" />
            </span>
            <p className="text-sm">Select a chat, or start a new one.</p>
          </div>
        )}
      </div>

      <NewChatDialog open={newChatOpen} onOpenChange={setNewChatOpen} onOpened={setActiveId} />
    </div>
  );
}

// ---- helpers --------------------------------------------------------------

function conversationTitle(c: Conversation, meId: string): string {
  if (c.type === "group") return c.name ?? "Group";
  const other = c.members.find((m) => m.profileId !== meId);
  return other ? memberName(other.profileId) : "Direct message";
}

function directOtherAvatar(c: Conversation, meId: string): string | undefined {
  const other = c.members.find((m) => m.profileId !== meId);
  return other ? memberById(other.profileId)?.avatarUrl : undefined;
}

function previewText(c: Conversation): string {
  const last = c.lastMessage;
  if (!last) return "No messages yet";
  if (last.content) return last.content;
  if (last.attachmentUrl) return isVoice(last) ? "🎤 Voice message" : "📎 Attachment";
  return "";
}

function shortTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return "Today";
  if (same(d, yesterday)) return "Yesterday";
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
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
  const preview = previewText(c);
  const time = c.lastMessage ? shortTime(c.lastMessage.createdAt) : "";
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors",
        active ? "bg-brand/10" : "hover:bg-accent/50"
      )}
    >
      {c.type === "group" ? (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary">
          <Users className="h-5 w-5 text-muted-foreground" />
        </span>
      ) : (
        <MemberAvatar member={{ name: title, avatarUrl: directOtherAvatar(c, meId) }} size="lg" />
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className={cn("truncate text-sm", c.unread > 0 ? "font-semibold" : "font-medium")}>
            {title}
          </p>
          <span className={cn("shrink-0 text-[11px]", c.unread > 0 ? "text-brand" : "text-muted-foreground")}>
            {time}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "truncate text-xs",
              c.unread > 0 ? "text-foreground/80" : "text-muted-foreground"
            )}
          >
            {preview}
          </p>
          {c.unread > 0 && (
            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-semibold text-brand-foreground">
              {c.unread}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ---- thread ---------------------------------------------------------------

function Thread({
  conversation: c,
  meId,
  onDeleted,
}: {
  conversation: Conversation;
  meId: string;
  onDeleted: () => void;
}) {
  const { data: messages, isLoading } = useMessages(c.id);
  const send = useSendMessage();
  const markRead = useMarkRead();
  const { organization } = useRole();
  useRealtimeMessages(c.id);

  const bottomRef = useRef<HTMLDivElement>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const isGroup = c.type === "group";
  const title = conversationTitle(c, meId);
  const subtitle = isGroup
    ? c.members.map((m) => memberName(m.profileId).split(" ")[0]).slice(0, 4).join(", ") +
      (c.members.length > 4 ? "…" : "")
    : "Direct message";

  useEffect(() => {
    markRead.mutate(c.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id, messages?.length]);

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
          void notifyRecipients({
            conversationId: c.id,
            recipientIds: c.members.filter((m) => m.profileId !== meId).map((m) => m.profileId),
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
      {/* header — for a group, clicking it opens member management */}
      <header className="flex items-center gap-3 border-b bg-card/80 px-5 py-3 backdrop-blur">
        <button
          type="button"
          disabled={!isGroup}
          onClick={() => isGroup && setManageOpen(true)}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-3 text-left",
            isGroup && "rounded-lg transition-opacity hover:opacity-80"
          )}
        >
          {isGroup ? (
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
              <Users className="h-5 w-5 text-muted-foreground" />
            </span>
          ) : (
            <MemberAvatar member={{ name: title, avatarUrl: directOtherAvatar(c, meId) }} size="md" />
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold leading-tight">{title}</p>
            <p className="truncate text-xs text-muted-foreground">
              {subtitle}
              {isGroup && " · manage"}
            </p>
          </div>
        </button>
        {isGroup && (
          <Button variant="ghost" size="icon-sm" onClick={() => setManageOpen(true)} aria-label="Group settings">
            <Settings className="h-4 w-4" />
          </Button>
        )}
      </header>

      {isGroup && (
        <GroupManageDialog
          conversation={c}
          open={manageOpen}
          onOpenChange={setManageOpen}
          onDeleted={onDeleted}
        />
      )}

      {/* messages — subtle dotted "paper" like WhatsApp, from theme tokens */}
      <div className="chat-bg flex-1 overflow-y-auto px-4 py-4 sm:px-8">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className={cn("h-10 rounded-2xl", i % 2 ? "ml-auto w-1/2" : "w-2/5")} />
            ))}
          </div>
        ) : messages && messages.length > 0 ? (
          <MessageList messages={messages} meId={meId} isGroup={isGroup} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
            <span className="text-3xl">👋</span>
            No messages yet — say hello.
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <MessageComposer
        conversationId={c.id}
        orgId={organization?.id ?? ""}
        onSend={handleSend}
        disabled={send.isPending}
      />
    </div>
  );
}

/** Renders messages with date separators and consecutive-run grouping. */
function MessageList({
  messages,
  meId,
  isGroup,
}: {
  messages: ChatMessage[];
  meId: string;
  isGroup: boolean;
}) {
  return (
    <div className="space-y-0.5">
      {messages.map((m, i) => {
        const prev = messages[i - 1];
        const next = messages[i + 1];
        const mine = m.senderId === meId;
        const newDay = !prev || dayLabel(prev.createdAt) !== dayLabel(m.createdAt);
        // A "run" is consecutive messages from the same sender with no day break.
        const firstOfRun = newDay || prev?.senderId !== m.senderId;
        const lastOfRun =
          !next || next.senderId !== m.senderId || dayLabel(next.createdAt) !== dayLabel(m.createdAt);

        return (
          <div key={m.id}>
            {newDay && (
              <div className="my-4 flex justify-center">
                <span className="rounded-full bg-secondary/80 px-3 py-1 text-[11px] font-medium text-muted-foreground backdrop-blur">
                  {dayLabel(m.createdAt)}
                </span>
              </div>
            )}
            <MessageBubble
              message={m}
              mine={mine}
              isGroup={isGroup}
              showName={isGroup && !mine && firstOfRun}
              showAvatar={isGroup && !mine && lastOfRun}
              tail={lastOfRun}
              tight={!firstOfRun}
            />
          </div>
        );
      })}
    </div>
  );
}

function MessageBubble({
  message: m,
  mine,
  isGroup,
  showName,
  showAvatar,
  tail,
  tight,
}: {
  message: ChatMessage;
  mine: boolean;
  isGroup: boolean;
  showName: boolean;
  showAvatar: boolean;
  tail: boolean;
  tight: boolean;
}) {
  const sender = m.senderId ? memberById(m.senderId) : undefined;
  const hasImage = m.attachmentUrl && m.attachmentType === "image" && !isVoice(m);

  return (
    <div className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", tight ? "mt-0.5" : "mt-2")}>
      {/* avatar gutter (group, others only) — keeps alignment even when hidden */}
      {isGroup && !mine && (
        <div className="w-7 shrink-0 self-end">
          {showAvatar && (
            <MemberAvatar member={{ name: sender?.name ?? "?", avatarUrl: sender?.avatarUrl }} size="sm" />
          )}
        </div>
      )}

      <div className={cn("flex max-w-[78%] flex-col", mine ? "items-end" : "items-start")}>
        {showName && (
          <span className="mb-0.5 ml-1 text-[11px] font-medium text-muted-foreground">
            {sender?.name ?? "Unknown"}
          </span>
        )}

        <div
          className={cn(
            "overflow-hidden text-sm shadow-sm",
            // Image messages get a tighter frame; text/file get bubble padding.
            hasImage ? "rounded-2xl p-1" : "px-3 py-2",
            mine
              ? "bg-brand text-brand-foreground"
              : "border bg-card text-foreground",
            // WhatsApp-style tail: square off the near-bottom corner on the last of a run.
            "rounded-2xl",
            tail && (mine ? "rounded-br-md" : "rounded-bl-md")
          )}
        >
          {m.attachmentUrl &&
            (isVoice(m) ? (
              <VoiceBubble message={m} />
            ) : (
              <AttachmentBubble message={m} mine={mine} />
            ))}

          {m.content && (
            <p className={cn("whitespace-pre-wrap break-words", hasImage && "px-2 pb-1 pt-1.5")}>
              {linkify(m.content)}
            </p>
          )}

          {/* time + read state, inline bottom-right like a messenger */}
          <span
            className={cn(
              "mt-0.5 flex items-center justify-end gap-1 text-[10px] leading-none",
              mine ? "text-brand-foreground/70" : "text-muted-foreground",
              hasImage && "px-2 pb-1"
            )}
          >
            {shortTime(m.createdAt)}
            {mine && <CheckCheck className="h-3 w-3" />}
          </span>
        </div>
      </div>
    </div>
  );
}
