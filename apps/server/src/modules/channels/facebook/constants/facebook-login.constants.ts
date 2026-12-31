/** Seconds a Facebook login state is kept in Redis before expiring. */
export const STATE_TTL_SECONDS = 30 * 60;

/** Without these the Page cannot receive or answer messages. */
export const REQUIRED_PERMISSIONS = [
	"pages_messaging",
	"pages_manage_metadata",
];

/** The permissions that Meta lists for the Messenger Platform. */
export const LOGIN_PERMISSIONS = [
	...REQUIRED_PERMISSIONS,
	"pages_show_list",
	"pages_read_engagement",
	"business_management",
];

/** Required to connect a Facebook Page to an organization. */
export const CONNECT_PERMISSION = "settings.organization.write";
