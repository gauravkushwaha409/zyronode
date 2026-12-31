import type { ApiResponse, ServerResponse } from "@package/api-client";

export namespace TeamInvitation {
	export type Status = "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED";

	export interface Item {
		id: string;
		email: string;
		status: Status;
		team: { id: string; name: string } | null;
		role: { id: string; name: string } | null;
		invitedBy: {
			id: string;
			firstName: string | null;
			lastName: string | null;
			email: string;
		} | null;
		expiresAt: string | null;
		createdAt: string;
	}

	export interface CreatePayload {
		email: string;
		roleId?: string;
		teamId?: string;
	}

	/** What the invited person sees before they accept. */
	export interface Preview {
		email: string;
		organization: { id: string; name: string };
		role: { id: string; name: string } | null;
		team: { id: string; name: string } | null;
		inviterName: string | null;
		expiresAt: string | null;
	}

	export interface AcceptPayload {
		token: string;
	}

	export type PreviewAxiosResponse = ApiResponse<Preview>;
	export type AcceptAxiosResponse = ApiResponse<{ organizationId: string }>;
	export type ListResponse = ServerResponse<Item[]>;
	export type ListAxiosResponse = ApiResponse<Item[]>;
	export type ItemAxiosResponse = ApiResponse<Item>;
	export type RevokeResponse = ServerResponse<{ id: string }>;
	export type RevokeAxiosResponse = ApiResponse<{ id: string }>;
}
