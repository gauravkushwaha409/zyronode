import { type ArgumentsHost, Catch, HttpException } from "@nestjs/common";
import { BaseWsExceptionFilter, WsException } from "@nestjs/websockets";

/**
 * Lets gateways use guards and services that throw HTTP exceptions. Without
 * it, the client gets only "Internal server error".
 */
@Catch(HttpException)
export class WsHttpExceptionFilter extends BaseWsExceptionFilter {
	catch(exception: HttpException, host: ArgumentsHost) {
		const response = exception.getResponse();
		const error_code =
			typeof response === "object" && "error_code" in response
				? response.error_code
				: null;
		super.catch(
			new WsException({
				status: "error",
				message: exception.message,
				error_code,
			}),
			host,
		);
	}
}
