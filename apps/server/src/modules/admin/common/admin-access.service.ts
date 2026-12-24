import { ForbiddenException, Injectable } from "@nestjs/common";
import { PrismaService } from "../../../infrastructure/prisma/prisma.service";

@Injectable()
export class AdminAccessService {
	constructor(private prisma: PrismaService) {}

	async assertSuperadmin(userId: string) {
		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: { platformRole: { select: { name: true, scope: true } } },
		});

		if (
			user?.platformRole?.scope !== "PLATFORM" ||
			user.platformRole.name.toLowerCase() !== "superadmin"
		) {
			throw new ForbiddenException("Only superadmin can manage platform roles");
		}
	}

	async assertPermission(userId: string, permissionKey: string) {
		const user = await this.prisma.user.findUnique({
			where: { id: userId },
			select: {
				platformRole: {
					select: {
						scope: true,
						permissions: {
							where: { permission: { key: permissionKey } },
							select: { permissionId: true },
						},
					},
				},
			},
		});
		if (
			user?.platformRole?.scope !== "PLATFORM" ||
			user.platformRole.permissions.length === 0
		) {
			throw new ForbiddenException({
				message: "You do not have permission to change organization plans",
				error_code: "ADMIN_PERMISSION_REQUIRED",
			});
		}
	}
}
