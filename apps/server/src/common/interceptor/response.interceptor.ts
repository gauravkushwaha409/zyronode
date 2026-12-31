import {
	CallHandler,
	ExecutionContext,
	Injectable,
	NestInterceptor,
} from "@nestjs/common";
import { Request, Response } from "express";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { ApiResponse } from "@/common/dto/api-response.dto";

@Injectable()
export class ResponseInterceptor<T>
	implements NestInterceptor<T, ApiResponse<T>>
{
	intercept(
		context: ExecutionContext,
		next: CallHandler,
	): Observable<ApiResponse<T>> {
		// HTTP-only: Socket.IO acks follow the shared signaling contract
		// verbatim (@package/call-signaling) and must not be wrapped.
		if (context.getType() !== "http") {
			return next.handle();
		}
		const ctx = context.switchToHttp();
		const response = ctx.getResponse<Response>();
		const request = ctx.getRequest<Request>();
		// Without the query: login callbacks carry one-time codes there.
		console.log("request url", request.path);

		if (request?.url?.startsWith("/api/v1/docs")) {
			return next.handle();
		}

		return next.handle().pipe(
			map((data) => {
				// allow controller to override message via data.message
				const message = data?.message ?? this.resolveMessage(request.method);
				const payload = data?.message
					? data.data !== undefined
						? data.data
						: data
					: data;

				return ApiResponse.success(
					payload,
					message,
					response.statusCode,
					data?.pagination,
				);
			}),
		);
	}

	private resolveMessage(method: string): string {
		const map: Record<string, string> = {
			GET: "Data fetched successfully",
			POST: "Created successfully",
			PUT: "Updated successfully",
			PATCH: "Updated successfully",
			DELETE: "Deleted successfully",
		};
		return map[method] ?? "Success";
	}
}
