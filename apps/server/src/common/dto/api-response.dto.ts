export class ApiResponse<T> {
	declare success: boolean;
	declare statusCode: number;
	declare message: string;
	declare data?: T;
	declare pagination?: unknown;
	declare error?: string;

	static success<T>(
		data: T,
		message = "Success",
		statusCode = 200,
		pagination?: unknown,
	): ApiResponse<T> {
		return { success: true, statusCode, message, data, pagination };
	}

	static error(
		message: string,
		statusCode: number,
		error: string,
	): ApiResponse<null> {
		return { success: false, statusCode, message, error };
	}
}
