import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import { getCurrentMembership } from "@/common/organization-access/current-membership";

/** The membership that OrganizationMemberGuard checked for this request. */
export const CurrentMembership = createParamDecorator(
	(_data: unknown, context: ExecutionContext) => getCurrentMembership(context),
);
