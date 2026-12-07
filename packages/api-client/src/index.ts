export type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";
export { createApiClient } from "./api-client";
export { BaseAPIService } from "./base-api.service";
export {
	FILE_SHARE_LIMIT_REACHED,
	getErrorCode,
	getErrorMessages,
	STORAGE_LIMIT_EXCEEDED,
} from "./error-messages";

export type { APIError, ApiResponse, ServerResponse } from "./types";
