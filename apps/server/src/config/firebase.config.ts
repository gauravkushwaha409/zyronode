import { registerAs } from "@nestjs/config";
import { normalizeSecret } from "./env.util";

export const firebaseConfig = registerAs("firebase", () => ({
	enabled: process.env.FCM_ENABLED !== "false",
	projectId: process.env.FIREBASE_PROJECT_ID,
	clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
	// Multi-line key, usually written with `\n` escapes in .env.
	privateKey: normalizeSecret(process.env.FIREBASE_PRIVATE_KEY)?.replace(
		/\\n/g,
		"\n",
	),
}));
