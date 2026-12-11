import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (request) => {
    const cleanupSecret = Deno.env.get("EVENT_COVER_CLEANUP_SECRET");
    if (request.method !== "POST") return new Response(null, { status: 405 });
    if (!cleanupSecret || request.headers.get("x-cleanup-secret") !== cleanupSecret) {
        return new Response(null, { status: 401 });
    }

    const url = Deno.env.get("SUPABASE_URL");
    const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !key) return new Response(null, { status: 500 });
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await admin.rpc("claim_expired_event_covers");
    if (error) return new Response(null, { status: 500 });

    const paths = (data as { path: string }[]).map(({ path }) => path);
    if (paths.length > 0) {
        const { error: deleteError } = await admin.storage.from("event-covers").remove(paths);
        if (deleteError) return new Response(null, { status: 502 });
    }

    return Response.json({ removed: paths.length });
});
