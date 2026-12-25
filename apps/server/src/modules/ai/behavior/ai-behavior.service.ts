import { ForbiddenException, Injectable } from "@nestjs/common";
import { AiParticipationMode } from "../../../generated/prisma/client";
import { PrismaService } from "../../../infrastructure/prisma/prisma.service";
import { UpdateAiBehaviorDto } from "./dto/update-ai-behavior.dto";

const NOT_ORGANIZATION_MEMBER = "You are not a member of this organization";
const AI_DISABLED = "Zyronode AI is turned off for this organization";

/** Public shape of an organization's AI behavior settings. */
export interface AiBehaviorResponse {
	masterEnabled: boolean;
	participationMode: AiParticipationMode;
	humanFirstWaitSeconds: number;
	greetingEnabled: boolean;
	greetingText: string | null;
}

/**
 * Defaults returned when an organization has never saved
 * its AI behavior settings.
 */
const DEFAULT_BEHAVIOR: AiBehaviorResponse = {
	masterEnabled: true,
	participationMode: AiParticipationMode.AI_FIRST,
	humanFirstWaitSeconds: 30,
	greetingEnabled: false,
	greetingText: null,
};

@Injectable()
export class AiBehaviorService {
	constructor(private readonly prisma: PrismaService) {}

	/**
	 * Returns the organization's AI behavior settings, falling back to
	 * defaults when nothing has been saved yet.
	 */
	async getBehavior(
		organizationId: string,
		userId: string,
	): Promise<AiBehaviorResponse> {
		await this.assertMembership(organizationId, userId);
		return this.getEffectiveSettings(organizationId);
	}

	/**
	 * Settings read for the AI runtime (queue workers, processors) where no
	 * logged-in user exists to membership-check. Falls back to defaults when
	 * the organization has never saved settings.
	 */
	async getEffectiveSettings(
		organizationId: string,
	): Promise<AiBehaviorResponse> {
		const settings = await this.prisma.aiBehaviorSettings.findUnique({
			where: { organizationId },
		});
		if (!settings) {
			return { ...DEFAULT_BEHAVIOR };
		}
		return this.toResponse(settings);
	}

	/**
	 * Refuses an agent-facing AI request while the organization's master AI
	 * toggle is off. Callers must check membership first.
	 */
	async assertAiEnabled(organizationId: string): Promise<void> {
		const { masterEnabled } = await this.getEffectiveSettings(organizationId);
		if (!masterEnabled) {
			throw new ForbiddenException({
				message: AI_DISABLED,
				error_code: "AI_DISABLED",
			});
		}
	}

	/** Creates or updates the organization's AI behavior settings. */
	async updateBehavior(
		dto: UpdateAiBehaviorDto,
		userId: string,
	): Promise<AiBehaviorResponse> {
		await this.assertMembership(dto.organizationId, userId);

		const settings = await this.prisma.aiBehaviorSettings.upsert({
			where: { organizationId: dto.organizationId },
			create: {
				organizationId: dto.organizationId,
				masterEnabled: dto.masterEnabled,
				participationMode: dto.participationMode,
				humanFirstWaitSeconds: dto.humanFirstWaitSeconds,
				greetingEnabled: dto.greetingEnabled,
				greetingText: dto.greetingText ?? null,
			},
			update: {
				masterEnabled: dto.masterEnabled,
				participationMode: dto.participationMode,
				humanFirstWaitSeconds: dto.humanFirstWaitSeconds,
				greetingEnabled: dto.greetingEnabled,
				greetingText: dto.greetingText ?? null,
			},
		});
		return this.toResponse(settings);
	}

	private async assertMembership(organizationId: string, userId: string) {
		const membership = await this.prisma.organizationMember.findUnique({
			where: { userId_organizationId: { userId, organizationId } },
		});
		if (!membership) {
			throw new ForbiddenException({
				message: NOT_ORGANIZATION_MEMBER,
				error_code: "NOT_ORGANIZATION_MEMBER",
			});
		}
	}

	private toResponse(settings: {
		masterEnabled: boolean;
		participationMode: AiParticipationMode;
		humanFirstWaitSeconds: number;
		greetingEnabled: boolean;
		greetingText: string | null;
	}): AiBehaviorResponse {
		return {
			masterEnabled: settings.masterEnabled,
			participationMode: settings.participationMode,
			humanFirstWaitSeconds: settings.humanFirstWaitSeconds,
			greetingEnabled: settings.greetingEnabled,
			greetingText: settings.greetingText,
		};
	}
}
