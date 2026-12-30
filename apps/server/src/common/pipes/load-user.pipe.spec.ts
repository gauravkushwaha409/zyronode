import { NotFoundException } from "@nestjs/common";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoadUserPipe } from "./load-user.pipe";

vi.mock("../../infrastructure/prisma/prisma.service", () => ({
	PrismaService: class {},
}));

describe("LoadUserPipe", () => {
	const findUnique = vi.fn();
	const pipe = new LoadUserPipe({ user: { findUnique } } as never);

	beforeEach(() => {
		findUnique.mockReset();
	});

	it("loads the user with this id, without secrets", async () => {
		const user = { id: "user-1", email: "a@test.local" };
		findUnique.mockResolvedValue(user);

		expect(await pipe.transform("user-1")).toBe(user);
		const [{ where, select }] = findUnique.mock.calls[0];
		expect(where).toEqual({ id: "user-1" });
		expect(select).toMatchObject({ email: true });
		expect(select).not.toHaveProperty("password");
		expect(select).not.toHaveProperty("googleId");
	});

	it("rejects a user that no longer exists", async () => {
		findUnique.mockResolvedValue(null);
		await expect(pipe.transform("deleted")).rejects.toBeInstanceOf(
			NotFoundException,
		);
	});

	it("rejects a request without a user, without a query", async () => {
		await expect(pipe.transform(undefined)).rejects.toBeInstanceOf(
			NotFoundException,
		);
		expect(findUnique).not.toHaveBeenCalled();
	});
});
