"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { MemberAvatar } from "@/components/shared/avatar-stack";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTeam } from "@/hooks/use-team";
import type { Project, ProjectMemberRole } from "@/lib/types";
import { useAddProjectMember } from "@/hooks/use-projects";
import { cn } from "@/lib/utils";

export function AddMemberDialog({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const add = useAddProjectMember();
  const { data: team } = useTeam();
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [role, setRole] = useState<ProjectMemberRole>("contributor");

  const existing = new Set(project.members.map((m) => m.memberId));
  const candidates = (team ?? []).filter(
    (m) =>
      m.status === "active" &&
      !existing.has(m.id) &&
      m.name.toLowerCase().includes(query.toLowerCase())
  );

  function submit() {
    if (!selectedId) return;
    add.mutate(
      { id: project.id, member: { memberId: selectedId, role } },
      {
        onSuccess: () => {
          toast.success("Member added to project");
          setSelectedId(null);
          setQuery("");
          onOpenChange(false);
        },
      }
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add member</DialogTitle>
          <DialogDescription>Add a teammate to {project.name} and set their role.</DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search teammates…"
            className="h-10 w-full rounded-xl border border-input bg-background pl-9 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <div className="max-h-56 space-y-1 overflow-y-auto">
          {candidates.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No teammates found.</p>
          )}
          {candidates.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedId(m.id)}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-colors",
                selectedId === m.id ? "border-foreground bg-accent/40" : "hover:bg-accent/30"
              )}
            >
              <MemberAvatar member={{ name: m.name }} size="sm" />
              <div className="flex-1">
                <p className="text-sm font-medium">{m.name}</p>
                <p className="text-xs text-muted-foreground">{m.title ?? m.email}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1">
            <Select value={role} onValueChange={(v) => setRole(v as ProjectMemberRole)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lead">Lead</SelectItem>
                <SelectItem value="reviewer">Reviewer</SelectItem>
                <SelectItem value="contributor">Contributor</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={submit} disabled={!selectedId || add.isPending}>
            Add member
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
