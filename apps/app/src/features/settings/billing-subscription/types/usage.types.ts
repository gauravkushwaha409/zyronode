import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";
import type { z } from "zod";
import type {
	storageAlertLevelSchema,
	storageBreakdownSchema,
	storageCheckSchema,
	usageKindSchema,
	usageRowSchema,
	usageSchema,
} from "../schemas/usage.schema";
import type { CheckoutErrors } from "./checkout.types";

export type Usage = z.infer<typeof usageSchema>;
export type UsageRow = z.infer<typeof usageRowSchema>;
export type UsageKind = z.infer<typeof usageKindSchema>;
export type StorageBreakdown = z.infer<typeof storageBreakdownSchema>;
export type StorageAlertLevel = z.infer<typeof storageAlertLevelSchema>;

export namespace UsageQuery {
	export type ServerResponseType = ServerResponse<Usage>;
	export type AxiosResponseType = ApiResponse<Usage>;
	export type ErrorResponseType = APIError<string, CheckoutErrors>;
}

export type StorageCheck = z.infer<typeof storageCheckSchema>;

export namespace CheckStorageMutation {
	export type Payload = { size_bytes: number };
	export type ServerResponseType = ServerResponse<StorageCheck>;
	export type AxiosResponseType = ApiResponse<StorageCheck>;
	export type ErrorResponseType = APIError<string, { code?: string }>;
}
