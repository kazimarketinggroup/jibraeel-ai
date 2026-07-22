import type { Activity, AppNotification } from "@/lib/types";
import { supabase, unwrap } from "./db";
import { toActivity, toNotification } from "./mappers";

export async function getNotifications(): Promise<AppNotification[]> {
  const rows = unwrap(
    await supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100)
  );
  return rows.map(toNotification);
}

export async function markRead(id: string): Promise<void> {
  const { error } = await supabase.from("notifications").update({ read: true }).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function markAllRead(): Promise<void> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;

  const { error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", data.user.id)
    .eq("read", false);
  if (error) throw new Error(error.message);
}

export async function getActivities(): Promise<Activity[]> {
  const rows = unwrap(
    await supabase
      .from("activities")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50)
  );
  return rows.map(toActivity);
}
