import { expect, it, vi } from "vitest";
import { getUploadedCoverPath, isEventCoverFileValid, uploadEventCover } from "../../features/events/services/eventCover.service";

const { upload, from } = vi.hoisted(() => {
    const upload = vi.fn();
    return { upload, from: vi.fn(() => ({ upload })) };
});

vi.mock("../../config/supabase", () => ({ supabase: { storage: { from } } }));

it("accepts supported photos and rejects empty, oversized and unsupported files", () => {
    expect(isEventCoverFileValid(new File(["photo"], "cover.webp", { type: "image/webp" }))).toBe(true);
    expect(isEventCoverFileValid(new File([], "empty.png", { type: "image/png" }))).toBe(false);
    expect(isEventCoverFileValid(new File([new Uint8Array(5 * 1024 * 1024 + 1)], "large.jpg", { type: "image/jpeg" }))).toBe(false);
    expect(isEventCoverFileValid(new File(["svg"], "cover.svg", { type: "image/svg+xml" }))).toBe(false);
});

it("uploads to the player's folder and returns only the object reference", async () => {
    upload.mockResolvedValue({ error: null });
    const photo = new File(["photo"], "cover.png", { type: "image/png" });
    const reference = await uploadEventCover(photo, "player-1");
    const path = getUploadedCoverPath(reference);

    expect(path).toMatch(/^player-1\/[0-9a-f-]{36}\.png$/);
    expect(from).toHaveBeenCalledWith("event-covers");
    expect(upload).toHaveBeenCalledWith(path, photo, expect.objectContaining({ upsert: false }));
    expect(getUploadedCoverPath("/beach-open-play.webp")).toBeNull();
});
