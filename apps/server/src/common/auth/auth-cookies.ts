import type { Response } from "express";

/**
 * Cookie names are intentionally separate for the portal and the platform
 * admin app. A browser can be logged into both at the same time without one
 * session overwriting the other.
 */
export const AUTH_COOKIES = {
	USER_ACCESS: "access",
	USER_REFRESH: "refresh",
	/** The active organization. Read by OrganizationMemberGuard. */
	ORGANIZATION: "organization",
	ADMIN_ACCESS: "admin_access",
	ADMIN_REFRESH: "admin_refresh",
} as const;

export function authCookieOptions(maxAge: number, secure: boolean) {
	return {
		httpOnly: true,
		secure,
		sameSite: "lax" as const,
		maxAge,
	};
}

const USER_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

/** Logs the portal user in on this browser, in the organization they used last. */
export function setUserAuthCookies(
	response: Response,
	tokens: { access: string; refresh: string },
	lastOrgId: string | null,
	secure: boolean,
) {
	const options = authCookieOptions(USER_COOKIE_MAX_AGE, secure);
	response.cookie(AUTH_COOKIES.USER_ACCESS, tokens.access, options);
	response.cookie(AUTH_COOKIES.USER_REFRESH, tokens.refresh, options);
	if (lastOrgId) setOrganizationCookie(response, lastOrgId, secure);
}

export function clearUserAuthCookies(response: Response) {
	response.clearCookie(AUTH_COOKIES.USER_ACCESS);
	response.clearCookie(AUTH_COOKIES.USER_REFRESH);
	response.clearCookie(AUTH_COOKIES.ORGANIZATION);
}

export function setAdminAuthCookies(
	response: Response,
	tokens: { access: string; refresh: string },
	secure: boolean,
) {
	const options = authCookieOptions(24 * 60 * 60 * 1000, secure);
	response.cookie(AUTH_COOKIES.ADMIN_ACCESS, tokens.access, options);
	response.cookie(AUTH_COOKIES.ADMIN_REFRESH, tokens.refresh, options);
}

export function clearAdminAuthCookies(response: Response) {
	response.clearCookie(AUTH_COOKIES.ADMIN_ACCESS);
	response.clearCookie(AUTH_COOKIES.ADMIN_REFRESH);
}

/** For when a logged-in user creates, joins or switches to an organization. */
export function setOrganizationCookie(
	response: Response,
	organizationId: string,
	secure: boolean,
) {
	response.cookie(
		AUTH_COOKIES.ORGANIZATION,
		organizationId,
		authCookieOptions(USER_COOKIE_MAX_AGE, secure),
	);
}
