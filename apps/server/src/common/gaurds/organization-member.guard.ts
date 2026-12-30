import {
	BadRequestException,
	type CanActivate,
	type ExecutionContext,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request } from "express";
import {
	OrganizationIdFrom,
	type OrganizationIdSource,
} from "../decorator/metadata/organization-id-from.decorator";
import { OrganizationAccessService } from "../organization-access/organization-access.service";

const READ_ORGANIZATION_ID: Record<
	OrganizationIdSource,
	(request: Request) => unknown
> = {
	param: (request) => request.params.organizationId,
	query: (request) => request.query.organizationId,
	body: (request) => request.body?.organizationId,
	cookie: (request) => request.cookies?.organization,
};

/**
 * Lets only members of the organization through. Put it after JwtAuthGuard
 * and add `@OrganizationIdFrom(...)`. Read the result with
 * `@CurrentMembership()`.
 */
@Injectable()
export class OrganizationMemberGuard implements CanActivate {
	constructor(
		private readonly reflector: Reflector,
		private readonly organizationAccessService: OrganizationAccessService,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const source = this.reflector.getAllAndOverride(OrganizationIdFrom, [
			context.getHandler(),
			context.getClass(),
		]);
		if (!source) {
			throw new Error(
				`${context.getClass().name}.${context.getHandler().name} uses OrganizationMemberGuard without @OrganizationIdFrom()`,
			);
		}

		const request = context.switchToHttp().getRequest();
		if (!request.user?.id) {
			throw new UnauthorizedException({
				message: "Authentication required",
				error_code: "UNAUTHENTICATED",
			});
		}

		// Not always a string: `?organizationId=a&organizationId=b` is an array.
		const organizationId = READ_ORGANIZATION_ID[source](request);
		if (typeof organizationId !== "string" || !organizationId) {
			throw new BadRequestException({
				message: "organizationId is required",
				error_code: "ORGANIZATION_ID_REQUIRED",
			});
		}

		request.membership = await this.organizationAccessService.getMembership(
			request.user.id,
			organizationId,
		);
		return true;
	}
}
