import type { Project, ProjectMember } from "@/lib/types";
import { nullify, supabase, unwrap } from "./db";
import { toProject } from "./mappers";

const SELECT = "*, project_members(user_id, role)";

export async function getProjects(): Promise<Project[]> {
  const rows = unwrap(
    await supabase.from("projects").select(SELECT).order("created_at", { ascending: false })
  );
  return rows.map(toProject);
}

export async function getProject(id: string): Promise<Project | undefined> {
  const { data, error } = await supabase.from("projects").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toProject(data) : undefined;
}

export type CreateProjectInput = Omit<Project, "id" | "createdAt" | "progress"> & {
  progress?: number;
};

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const { data: userRes } = await supabase.auth.getUser();

  const row = unwrap(
    await supabase
      .from("projects")
      .insert(
        nullify({
          name: input.name,
          description: input.description,
          status: input.status,
          due_date: input.dueDate,
          created_by: userRes.user?.id ?? null,
        })
      )
      .select("*")
      .single()
  );

  if (input.members?.length) {
    const { error } = await supabase.from("project_members").insert(
      input.members.map((m) => ({
        project_id: row.id,
        user_id: m.memberId,
        role: m.role,
      }))
    );
    if (error) throw new Error(error.message);
  }

  return (await getProject(row.id))!;
}

export async function updateProject(
  id: string,
  patch: Partial<Project>
): Promise<Project> {
  const { error } = await supabase
    .from("projects")
    .update(
      nullify({
        ...(patch.name !== undefined && { name: patch.name }),
        ...(patch.description !== undefined && { description: patch.description }),
        ...(patch.status !== undefined && { status: patch.status }),
        ...(patch.progress !== undefined && { progress: patch.progress }),
        ...(patch.dueDate !== undefined && { due_date: patch.dueDate }),
      })
    )
    .eq("id", id);
  if (error) throw new Error(error.message);

  return (await getProject(id))!;
}

export async function addProjectMember(
  id: string,
  member: ProjectMember
): Promise<Project> {
  const { error } = await supabase
    .from("project_members")
    .upsert(
      { project_id: id, user_id: member.memberId, role: member.role },
      { onConflict: "project_id,user_id" }
    );
  if (error) throw new Error(error.message);

  return (await getProject(id))!;
}

export async function removeProjectMember(
  id: string,
  memberId: string
): Promise<Project> {
  const { error } = await supabase
    .from("project_members")
    .delete()
    .eq("project_id", id)
    .eq("user_id", memberId);
  if (error) throw new Error(error.message);

  return (await getProject(id))!;
}

/** Admin-only: mark the whole project complete and pin it at 100%. */
export async function completeProject(id: string): Promise<Project> {
  return updateProject(id, { status: "completed", progress: 100 });
}

/**
 * Reopen a completed project. Progress recalculates from its tasks — nudging
 * a task is the simplest way to fire the database trigger.
 */
export async function reopenProject(id: string): Promise<Project> {
  const updated = await updateProject(id, { status: "active" });

  const tasks = unwrap(
    await supabase.from("tasks").select("id, status").eq("project_id", id)
  );

  if (tasks.length) {
    const done = tasks.filter(
      (t: { status: string }) => t.status === "done"
    ).length;
    return updateProject(id, {
      progress: Math.round((done / tasks.length) * 100),
    });
  }

  return updated;
}
