import {
	ForbiddenException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class OrganizationRepository {
	constructor(private readonly prisma: PrismaService) {}

	async findOrganizationAndMember(userId: string, organizationId?: string) {
		const resolvedId = await this.resolveOrganizationId(userId, organizationId);

		const member = await this.prisma.organizationMember.findUnique({
			where: {
				userId_organizationId: { userId, organizationId: resolvedId },
			},
		});

		if (!member) {
			throw new ForbiddenException({
				message: "You are not a member of this organization",
				error_code: "NOT_ORGANIZATION_MEMBER",
			});
		}

		const organization = await this.prisma.organization.findUnique({
			where: { id: resolvedId },
			include: { plan: true },
		});

		if (!organization) {
			throw new NotFoundException("Organization not found");
		}

		return { organization, member };
	}

	private async resolveOrganizationId(
		userId: string,
		organizationId?: string,
	): Promise<string> {
		if (organizationId) return organizationId;

		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: { lastOrgId: true },
		});

		return user?.lastOrgId ?? "";
	}
}
