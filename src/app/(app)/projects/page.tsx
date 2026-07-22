"use client";

import { useMemo, useState } from "react";
import { FolderKanban, Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import { ProjectCard } from "@/components/projects/project-card";
import { ProjectFormDialog } from "@/components/projects/project-form-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { RequireRole } from "@/components/shared/require-role";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useProjects } from "@/hooks/use-projects";
import { useTasks } from "@/hooks/use-tasks";
import { useRole } from "@/hooks/use-role";

export default function ProjectsPage() {
  const { data: projects, isLoading } = useProjects();
  const { data: tasks } = useTasks();
  const { isAdmin, isEmployee, currentUser } = useRole();
  const [formOpen, setFormOpen] = useState(false);

  // Employees only see projects they're a member of.
  const scoped = useMemo(() => {
    let list = projects ?? [];
    if (isEmployee) list = list.filter((p) => p.members.some((m) => m.memberId === currentUser.id));
    return list;
  }, [projects, isEmployee, currentUser.id]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        subtitle={isEmployee ? "Projects you're a member of." : "Everything your team is building."}
        action={
          <RequireRole allow={["admin"]}>
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4" /> New project
            </Button>
          </RequireRole>
        }
      />

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-52" />
          ))}
        </div>
      ) : scoped.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description={isAdmin ? "Create a project to organize tasks and collaborate." : "You're not a member of any projects yet."}
          action={
            isAdmin ? (
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="h-4 w-4" /> New project
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {scoped.map((project, i) => {
            const pTasks = tasks?.filter((t) => t.projectId === project.id) ?? [];
            const done = pTasks.filter((t) => t.status === "done").length;
            return (
              <ProjectCard
                key={project.id}
                project={project}
                index={i}
                taskSummary={pTasks.length ? `${done}/${pTasks.length} tasks` : undefined}
              />
            );
          })}
        </div>
      )}

      <ProjectFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </div>
  );
}
