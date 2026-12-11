import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";

/** The active workspace id from the `organization` cookie, if any. */
export const ActiveOrganizationId = createParamDecorator(
	(_data: unknown, context: ExecutionContext): string | undefined => {
		const request = context.switchToHttp().getRequest<Request>();
		return request.cookies?.organization as string | undefined;
	},
);
