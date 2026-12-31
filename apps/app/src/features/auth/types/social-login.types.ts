import type { ApiResponse } from "@package/api-client";

export type SocialProvider = "google" | "facebook" | "github";

export type SocialProvidersResponse = ApiResponse<SocialProvider[]>;
