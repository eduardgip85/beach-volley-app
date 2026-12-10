import { supabase } from "../../../config/supabase";

export async function getAllUsers() {
  const pageSize = 100;
  const query = () => supabase
    .from("profiles")
    .select("id, full_name, email, role, created_at")
    .order("created_at", { ascending: false })
    .order("id", { ascending: true });

  const first = await query().range(0, pageSize - 1);
  if (first.error) throw first.error;

  const users = [...first.data];
  let batchSize = first.data.length;
  while (batchSize === pageSize) {
    const offset = users.length;
    const { data, error } = await query().range(offset, offset + pageSize - 1);
    if (error) throw error;
    users.push(...data);
    batchSize = data.length;
  }
  return users;
}

export async function deleteEvent(eventId: string): Promise<void> {
  const { error } = await supabase.from("events").delete().eq("id", eventId);

  if (error) throw error;
}
