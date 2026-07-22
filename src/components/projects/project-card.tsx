"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { ProjectStatusBadge } from "@/components/shared/status-badge";
import { AvatarStack } from "@/components/shared/avatar-stack";
import { ProgressBar } from "@/components/shared/progress-bar";
import type { Project } from "@/lib/types";
import { memberById } from "@/lib/lookups";
import { EASE } from "@/lib/utils";
import { shortDate } from "@/lib/format";
import { CalendarDays, ListChecks } from "lucide-react";

export function ProjectCard({
  project,
  index = 0,
  taskSummary,
}: {
  project: Project;
  index?: number;
  /** e.g. "3/8 tasks" — shown on the card footer when provided. */
  taskSummary?: string;
}) {
  const members = project.members
    .map((m) => memberById(m.memberId))
    .filter(Boolean)
    .map((m) => ({ id: m!.id, name: m!.name, avatarUrl: m!.avatarUrl }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE, delay: index * 0.05 }}
    >
      <Link href={`/projects/${project.id}`}>
        <Card className="h-full p-5 transition-shadow hover:shadow-soft-lg">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold leading-snug">{project.name}</h3>
            <ProjectStatusBadge status={project.status} />
          </div>
          {project.description && (
            <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
          )}

          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium tabular-nums">{project.progress}%</span>
            </div>
            <ProgressBar value={project.progress} />
          </div>

          <div className="mt-5 flex items-center justify-between">
            <AvatarStack members={members} size="sm" />
            <div className="flex items-center gap-3">
              {taskSummary && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <ListChecks className="h-3 w-3" />
                  {taskSummary}
                </span>
              )}
              {project.dueDate && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <CalendarDays className="h-3 w-3" />
                  {shortDate(project.dueDate)}
                </span>
              )}
            </div>
          </div>
        </Card>
      </Link>
    </motion.div>
  );
}
