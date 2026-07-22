import type { Project, Role, Task } from "./types";

/**
 * Central task/project permission rules.
 *
 * - Admins (and the workspace owner) can do anything.
 * - Employees may edit and complete ONLY the tasks assigned to them.
 * - Employees may never delete a task.
 * - Only admins create projects, assign members, and mark a project complete.
 */

export interface Actor {
  id: string;
  role: Role;
}

export function isAdminActor(actor: Actor) {
  return actor.role === "admin";
}

/** Edit a task's fields (title, due date, priority, assignee…). */
export function canEditTask(actor: Actor, task: Task) {
  if (isAdminActor(actor)) return true;
  return task.assigneeIds.includes(actor.id);
}

/** Toggle a task between done / not done. */
export function canToggleTask(actor: Actor, task: Task) {
  return canEditTask(actor, task);
}

/** Delete a task — admins only. */
export function canDeleteTask(actor: Actor) {
  return isAdminActor(actor);
}

/** Reassign a task to a different person — admins only. */
export function canReassignTask(actor: Actor) {
  return isAdminActor(actor);
}

/** Create tasks inside a project — admins only. */
export function canCreateProjectTask(actor: Actor) {
  return isAdminActor(actor);
}

/** Manage project settings: members, status, completion — admins only. */
export function canManageProject(actor: Actor) {
  return isAdminActor(actor);
}

/** Comment on a project: any admin, or any member of that project. */
export function canCommentOnProject(actor: Actor, project: Project) {
  if (isAdminActor(actor)) return true;
  return project.members.some((m) => m.memberId === actor.id);
}

/** View a project at all: any admin, or any member of that project. */
export function canViewProject(actor: Actor, project: Project) {
  return canCommentOnProject(actor, project);
}

/** Human-readable reason a task is locked, for the UI banner. */
export function taskLockReason(
  actor: Actor,
  task: Task,
  assignedByName: string
): string | null {
  if (canEditTask(actor, task)) return null;
  return `Assigned to someone else by ${assignedByName} — view only. You can still comment.`;
}
