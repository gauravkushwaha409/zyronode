import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";

/**
 * API-side participation mode — matches the server's Prisma enum.
 *
 * The behavior form (`AI_PARTICIPANT_MODES`) uses the same values, so form
 * values flow to the API without conversion.
 */
export const AI_PARTICIPATION_MODES = [
	"AI_FIRST",
	"HUMAN_FIRST",
	"OFF",
] as const;
export type AiParticipationMode = (typeof AI_PARTICIPATION_MODES)[number];

/** `GET` / `PUT /ai-behavior` response payload. */
export interface AiBehavior {
	masterEnabled: boolean;
	participationMode: AiParticipationMode;
	humanFirstWaitSeconds: number;
	greetingEnabled: boolean;
	greetingText: string | null;
}

export namespace AiBehaviorApi {
	/** `PUT /ai-behavior` request body. */
	export interface UpdatePayload {
		organizationId: string;
		masterEnabled: boolean;
		participationMode: AiParticipationMode;
		humanFirstWaitSeconds: number;
		greetingEnabled: boolean;
		greetingText?: string;
	}

	export type ServerResponseType = ServerResponse<AiBehavior>;
	export type AxiosResponseType = ApiResponse<AiBehavior>;
	export type ErrorResponseType = APIError<string>;
}
