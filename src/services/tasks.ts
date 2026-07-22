import type { Task, TaskStatus } from "@/lib/types";
import { nullify, supabase, unwrap } from "./db";
import { toTask } from "./mappers";

// Assignees live in a join table, so every read pulls them along.
const SELECT = "*, task_assignees(user_id)";

export async function getTasks(): Promise<Task[]> {
  const rows = unwrap(
    await supabase.from("tasks").select(SELECT).order("created_at", { ascending: false })
  );
  return rows.map(toTask);
}

export async function getTask(id: string): Promise<Task | undefined> {
  const { data, error } = await supabase.from("tasks").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toTask(data) : undefined;
}

export type CreateTaskInput = Omit<Task, "id" | "createdAt">;

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const row = unwrap(
    await supabase
      .from("tasks")
      .insert(
        nullify({
          title: input.title,
          description: input.description,
          status: input.status,
          priority: input.priority,
          assigned_by_id: input.assignedById,
          due_date: input.dueDate,
          project_id: input.projectId,
          deal_id: input.dealId,
          client_id: input.clientId,
        })
      )
      .select("*")
      .single()
  );

  await setAssignees(row.id, input.assigneeIds);
  return (await getTask(row.id))!;
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<Task> {
  const columns = nullify({
    ...(patch.title !== undefined && { title: patch.title }),
    ...(patch.description !== undefined && { description: patch.description }),
    ...(patch.status !== undefined && { status: patch.status }),
    ...(patch.priority !== undefined && { priority: patch.priority }),
    ...(patch.dueDate !== undefined && { due_date: patch.dueDate }),
    ...(patch.projectId !== undefined && { project_id: patch.projectId }),
    ...(patch.dealId !== undefined && { deal_id: patch.dealId }),
    ...(patch.clientId !== undefined && { client_id: patch.clientId }),
  });

  if (Object.keys(columns).length > 0) {
    const { error } = await supabase.from("tasks").update(columns).eq("id", id);
    if (error) throw new Error(error.message);
  }

  if (patch.assigneeIds) {
    await setAssignees(id, patch.assigneeIds);
  }

  return (await getTask(id))!;
}

export async function updateTaskStatus(id: string, status: TaskStatus): Promise<Task> {
  return updateTask(id, { status });
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Replace the assignee set, leaving people who are already on it untouched. */
async function setAssignees(taskId: string, userIds: string[]): Promise<void> {
  const existing = unwrap(
    await supabase.from("task_assignees").select("user_id").eq("task_id", taskId)
  ).map((r: { user_id: string }) => r.user_id);

  const toAdd = userIds.filter((id) => !existing.includes(id));
  const toRemove = existing.filter((id: string) => !userIds.includes(id));

  if (toRemove.length) {
    const { error } = await supabase
      .from("task_assignees")
      .delete()
      .eq("task_id", taskId)
      .in("user_id", toRemove);
    if (error) throw new Error(error.message);
  }

  if (toAdd.length) {
    const { error } = await supabase
      .from("task_assignees")
      .insert(toAdd.map((user_id) => ({ task_id: taskId, user_id })));
    if (error) throw new Error(error.message);
  }
}
