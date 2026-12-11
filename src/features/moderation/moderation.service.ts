import { supabase } from "../../config/supabase";

export const reportReasons = ["harassment", "spam", "other"] as const;
export type ReportReason = typeof reportReasons[number];
export type ReportDecision = "dismissed" | "hidden" | "suspended";

export interface ChatReport {
    id: string;
    event_id: string;
    sender_id: string;
    message_body: string;
    message_sent_at: string;
    reason: ReportReason;
    decision: ReportDecision | null;
    reviewed_at: string | null;
}

export async function blockPlayer(playerId: string) {
    const { error } = await supabase.from("user_blocks").insert({ blocked_id: playerId });
    if (error && error.code !== "23505") throw error;
}

export async function unblockPlayer(playerId: string) {
    const { error } = await supabase.from("user_blocks").delete().eq("blocked_id", playerId);
    if (error) throw error;
}

export async function getBlockedPlayers() {
    const { data, error } = await supabase.from("user_blocks")
        .select("blocked_id, player:profiles!user_blocks_blocked_id_fkey(full_name)")
        .order("blocked_id");
    if (error) throw error;
    return data.map(({ blocked_id, player }) => ({
        id: blocked_id,
        name: (Array.isArray(player) ? player[0] : player)?.full_name ?? "",
    }));
}

export async function reportChatMessage(messageId: string, reason: ReportReason) {
    const { error } = await supabase.from("chat_reports").insert({ message_id: messageId, reason });
    if (error && error.code !== "23505") throw error;
}

export async function getChatReports(reviewed: boolean, page: number) {
    const pageSize = 20;
    const query = supabase.from("chat_reports")
        .select("id, event_id, sender_id, message_body, message_sent_at, reason, decision, reviewed_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });
    const { data, error } = await (reviewed ? query.not("decision", "is", null) : query.is("decision", null))
        .range(page * pageSize, (page + 1) * pageSize);
    if (error) throw error;
    return { reports: (data as ChatReport[]).slice(0, pageSize), hasNext: data.length > pageSize };
}

export async function reviewChatReport(reportId: string, decision: ReportDecision) {
    const { error } = await supabase.rpc("review_chat_report", { report_id: reportId, outcome: decision });
    if (error) throw error;
}
