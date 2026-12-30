import {
	BadRequestException,
	type CanActivate,
	type ExecutionContext,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import {
	OrganizationIdFrom,
	type OrganizationIdSource,
} from "../decorator/metadata/organization-id-from.decorator";
import { setCurrentMembership } from "../organization-access/current-membership";
import { OrganizationAccessService } from "../organization-access/organization-access.service";

/** The parts of an HTTP request or a WebSocket message that the guard reads. */
interface GuardedRequest {
	user?: { id?: string };
	params?: Record<string, unknown>;
	query?: Record<string, unknown>;
	body?: Record<string, unknown>;
	cookies?: Record<string, unknown>;
}

const READ_ORGANIZATION_ID: Record<
	OrganizationIdSource,
	(request: GuardedRequest) => unknown
> = {
	param: (request) => request.params?.organizationId,
	query: (request) => request.query?.organizationId,
	body: (request) => request.body?.organizationId,
	cookie: (request) => request.cookies?.organization,
};

function requestOf(context: ExecutionContext): GuardedRequest {
	if (context.getType() !== "ws") return context.switchToHttp().getRequest();
	const socket = context.switchToWs();
	return { user: socket.getClient().data?.user, body: socket.getData() };
}

/**
 * Lets only members of the organization through. Add `@OrganizationIdFrom(...)`
 * and read the result with `@CurrentMembership()`.
 *
 * HTTP: put it after JwtAuthGuard. WebSocket: the gateway sets
 * `client.data.user` on connection, the message is the "body", and the
 * gateway needs WsHttpExceptionFilter to report why a message was refused.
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

		const request = requestOf(context);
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

		setCurrentMembership(
			context,
			await this.organizationAccessService.getMembership(
				request.user.id,
				organizationId,
			),
		);
		return true;
	}
}
