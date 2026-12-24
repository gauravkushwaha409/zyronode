import { ForbiddenException } from "@nestjs/common";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiBehaviorService } from "../ai-behavior/ai-behavior.service";
import { AiController } from "./ai.controller";

vi.mock("../generated/prisma/client", () => ({
	AiParticipationMode: { AI_FIRST: "AI_FIRST" },
}));
vi.mock("../prisma/prisma.service", () => ({ PrismaService: class {} }));
vi.mock("./ai.service", () => ({ AiService: class {} }));

describe("AiController master toggle", () => {
	const rewrite = vi.fn();
	const suggestReply = vi.fn();
	const findMembership = vi.fn();
	const findSettings = vi.fn();
	let controller: AiController;

	beforeEach(() => {
		vi.resetAllMocks();
		findMembership.mockResolvedValue({ id: "member-1" });
		const prisma = {
			organizationMember: { findUnique: findMembership },
			aiBehaviorSettings: { findUnique: findSettings },
		};
		const dependencies = [
			{ rewrite, suggestReply },
			new AiBehaviorService(prisma as never),
			prisma,
		] as unknown as ConstructorParameters<typeof AiController>;
		controller = new AiController(...dependencies);
	});

	const callRewrite = () =>
		controller.rewrite(
			{ organizationId: "org-1", text: "hi", action: "friendly" },
			"user-1",
		);
	const callSuggestReply = () =>
		controller.suggestReply("conv-1", { organizationId: "org-1" }, "user-1");

	it.each([
		["rewrite", callRewrite, rewrite],
		["suggest-reply", callSuggestReply, suggestReply],
	])("%s is refused while the toggle is off", async (_name, call, service) => {
		findSettings.mockResolvedValue({ masterEnabled: false });

		await expect(call()).rejects.toMatchObject({
			status: 403,
			response: { error_code: "AI_DISABLED" },
		});
		expect(service).not.toHaveBeenCalled();
	});

	it.each([
		["rewrite", callRewrite, rewrite],
		["suggest-reply", callSuggestReply, suggestReply],
	])("%s works when no settings are saved", async (_name, call, service) => {
		findSettings.mockResolvedValue(null);

		await call();

		expect(service).toHaveBeenCalledOnce();
	});

	it("rewrite is refused for an organization the user does not belong to", async () => {
		findMembership.mockResolvedValue(null);

		await expect(callRewrite()).rejects.toBeInstanceOf(ForbiddenException);
		expect(findSettings).not.toHaveBeenCalled();
		expect(rewrite).not.toHaveBeenCalled();
	});
});
