import { Reflector } from "@nestjs/core";

/** The role permission that OrganizationMemberGuard also asks for, such as `inbox.read`. */
export const RequirePermission = Reflector.createDecorator<string>();
