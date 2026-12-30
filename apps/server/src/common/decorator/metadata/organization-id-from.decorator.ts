import { Reflector } from "@nestjs/core";

/** Where a route carries its organization id. */
export type OrganizationIdSource = "param" | "query" | "body" | "cookie";

/**
 * Tells OrganizationMemberGuard where to read the organization id. Name the
 * place the handler itself uses: otherwise the guard could check one
 * organization while the handler works on another.
 */
export const OrganizationIdFrom =
	Reflector.createDecorator<OrganizationIdSource>();
