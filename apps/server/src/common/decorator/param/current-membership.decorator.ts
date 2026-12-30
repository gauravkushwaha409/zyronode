import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Membership } from "../../organization-access/organization-access.service";

/** The membership that OrganizationMemberGuard checked for this request. */
export const CurrentMembership = createParamDecorator(
	(_data: unknown, context: ExecutionContext): Membership =>
		context.switchToHttp().getRequest().membership,
);
