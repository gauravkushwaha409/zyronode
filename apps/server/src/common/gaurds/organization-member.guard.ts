import {
	BadRequestException,
	type CanActivate,
	type ExecutionContext,
	ForbiddenException,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import {
	OrganizationIdFrom,
	type OrganizationIdSource,
} from "@/common/decorator/metadata/organization-id-from.decorator";
import { RequirePermission } from "@/common/decorator/metadata/require-permission.decorator";
import { setCurrentMembership } from "@/common/organization-access/current-membership";
import { OrganizationAccessService } from "@/common/organization-access/organization-access.service";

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
 * and read the result with `@CurrentMembership()`. Add
 * `@RequirePermission(...)` when the role also needs a permission.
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
		const targets = [context.getHandler(), context.getClass()];
		const source = this.reflector.getAllAndOverride(OrganizationIdFrom, targets);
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

		const membership = await this.organizationAccessService.getMembership(
			request.user.id,
			organizationId,
		);
		const permission = this.reflector.getAllAndOverride(
			RequirePermission,
			targets,
		);
		if (permission && !membership.hasPermission(permission)) {
			throw new ForbiddenException({
				message: "You do not have permission to do this",
				error_code: "PERMISSION_DENIED",
			});
		}

		setCurrentMembership(context, membership);
		return true;
	}
}
