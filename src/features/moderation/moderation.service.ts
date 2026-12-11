import { supabase } from "../../config/supabase";

export const reportReasons = ["harassment", "spam", "other"] as const;
export type ReportReason = typeof reportReasons[number];
export type ReportDecision = "dismissed" | "hidden" | "suspended";
export type ReportKind = "chat" | "events";
export type RestrictionScope = "chat" | "events";

export interface ChatReport {
    id: string;
    event_id: string;
    sender_id: string;
    reporter_id: string | null;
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

export async function reportEvent(eventId: string, reason: ReportReason) {
    const { error } = await supabase.from("event_reports").insert({ event_id: eventId, reason });
    if (error && error.code !== "23505") throw error;
}

export async function getContentReports(kind: ReportKind, reviewed: boolean, page: number, playerId?: string) {
    const pageSize = 20;
    const query = supabase.from(kind === "chat" ? "chat_reports" : "event_reports")
        .select("id, event_id, sender_id, reporter_id, message_body, message_sent_at, reason, decision, reviewed_at")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false });
    if (playerId) query.eq("sender_id", playerId);
    const { data, error } = await (reviewed ? query.not("decision", "is", null) : query.is("decision", null))
        .range(page * pageSize, (page + 1) * pageSize);
    if (error) throw error;
    const reports = (data as ChatReport[]).slice(0, pageSize);
    const ids = [...new Set([
        ...(playerId ? [playerId] : []),
        ...reports.flatMap(({ sender_id, reporter_id }) => reporter_id ? [sender_id, reporter_id] : [sender_id]),
    ])];
    if (!ids.length) return { reports, hasNext: false, players: [] as ModerationPlayer[], restrictions: [] as PlayerRestriction[] };
    const [players, restrictions] = await Promise.all([
        supabase.rpc("get_moderation_players", { player_ids: ids }),
        supabase.from("player_restrictions").select("player_id, scope, expires_at")
            .in("player_id", ids).is("revoked_at", null)
            .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`),
    ]);
    if (players.error) throw players.error;
    if (restrictions.error) throw restrictions.error;
    return {
        reports,
        hasNext: data.length > pageSize,
        players: players.data as ModerationPlayer[],
        restrictions: restrictions.data as PlayerRestriction[],
    };
}

export interface ModerationPlayer {
    player_id: string;
    full_name: string;
    total_reports: number;
    confirmed_reports: number;
}

export interface PlayerRestriction {
    player_id: string;
    scope: RestrictionScope;
    expires_at: string | null;
}

export async function reviewContentReport(kind: ReportKind, reportId: string, decision: Exclude<ReportDecision, "suspended">) {
    const { error } = await supabase.rpc(kind === "chat" ? "review_chat_report" : "review_event_report", { report_id: reportId, outcome: decision });
    if (error) throw error;
}

export async function setPlayerRestriction(playerId: string, scope: RestrictionScope, days: number | null, lift = false) {
    const { error } = await supabase.rpc("set_player_restriction", {
        target_player: playerId, action_scope: scope, duration_days: days, lift,
    });
    if (error) throw error;
}
