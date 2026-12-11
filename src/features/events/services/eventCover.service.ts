import { supabase } from "../../../config/supabase";

const bucket = "event-covers";
const prefix = "event-cover:";
const extensions: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
};

export function getUploadedCoverPath(reference: string | null | undefined) {
    return reference?.startsWith(prefix) ? reference.slice(prefix.length) : null;
}

export function isEventCoverFileValid(file: File) {
    return Object.hasOwn(extensions, file.type) && file.size > 0 && file.size <= 5 * 1024 * 1024;
}

export async function uploadEventCover(file: File, playerId: string) {
    if (!isEventCoverFileValid(file)) throw new Error("invalid_event_cover");
    const path = `${playerId}/${crypto.randomUUID()}.${extensions[file.type]}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, {
        contentType: file.type,
        cacheControl: "60",
        upsert: false,
    });
    if (error) throw new Error("event_cover_upload_failed");
    return prefix + path;
}

export async function getSignedEventCover(path: string) {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 300);
    if (error) return null;
    return data.signedUrl;
}
