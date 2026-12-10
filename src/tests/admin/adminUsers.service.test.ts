import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    deleteEvent,
    getAllUsers,
} from "../../features/admin/services/adminUsers.service";

const mockSelect = vi.fn();
const mockOrder = vi.fn();
const mockRange = vi.fn();
const mockDelete = vi.fn();
const mockEq = vi.fn();

vi.mock("../../config/supabase", () => ({
    supabase: {
        from: vi.fn((table: string) => {
        if (table === "profiles") {
            return {
            select: mockSelect,
            };
        }

        return {
            delete: mockDelete,
        };
        }),
    },
}));

describe("adminUsers.service", () => {
    beforeEach(() => {
        vi.clearAllMocks();

        mockSelect.mockReturnValue({
        order: mockOrder,
        });
        mockOrder.mockReturnValue({ order: mockOrder, range: mockRange });

        mockDelete.mockReturnValue({
        eq: mockEq,
        });
    });

    describe("getAllUsers", () => {
        it("should return all users ordered by created_at desc", async () => {
            const users = [
                {
                id: "user-1",
                email: "test@test.com",
                full_name: "Test User",
                role: "player",
                created_at: "2026-05-01",
                },
            ];

            mockRange.mockResolvedValue({
                data: users,
                error: null,
            });

            const result = await getAllUsers();

            expect(result).toEqual(users);
            expect(mockSelect).toHaveBeenCalledWith("id, full_name, email, role, created_at");
            expect(mockOrder).toHaveBeenCalledWith("created_at", {
                ascending: false,
            });
            expect(mockOrder).toHaveBeenCalledWith("id", { ascending: true });
            expect(mockRange).toHaveBeenCalledWith(0, 99);
        });

        it("continues loading profiles beyond the first batch", async () => {
            const firstBatch = Array.from({ length: 100 }, (_, index) => ({ id: String(index) }));
            const finalBatch = [{ id: "100" }];
            mockRange
                .mockResolvedValueOnce({ data: firstBatch, error: null })
                .mockResolvedValueOnce({ data: finalBatch, error: null });

            await expect(getAllUsers()).resolves.toEqual([...firstBatch, ...finalBatch]);
            expect(mockRange).toHaveBeenNthCalledWith(2, 100, 199);
        });

        it("should throw when users query fails", async () => {
            mockRange.mockResolvedValue({
                data: null,
                error: new Error("Users failed"),
            });

            await expect(getAllUsers()).rejects.toThrow("Users failed");
        });
    });

    describe("deleteEvent", () => {
        it("should delete an event by id", async () => {
            mockEq.mockResolvedValue({
                error: null,
            });

            await deleteEvent("event-1");

            expect(mockDelete).toHaveBeenCalled();
            expect(mockEq).toHaveBeenCalledWith("id", "event-1");
        });

        it("should throw when delete fails", async () => {
            mockEq.mockResolvedValue({
                error: new Error("Delete failed"),
            });

            await expect(deleteEvent("event-1")).rejects.toThrow("Delete failed");
        });
    });
});
