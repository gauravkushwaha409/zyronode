import { Logger, type Provider } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { type App, cert, getApps, initializeApp } from "firebase-admin/app";
import { firebaseConfig } from "../../config";

export const FIREBASE_APP = Symbol("FIREBASE_APP");

const FIREBASE_APP_NAME = "zyronode-fcm";

export const firebaseAppProvider: Provider = {
	provide: FIREBASE_APP,
	inject: [firebaseConfig.KEY],
	useFactory: (firebase: ConfigType<typeof firebaseConfig>): App | null => {
		const logger = new Logger("Firebase");
		const { enabled, projectId, clientEmail, privateKey } = firebase;

		if (!enabled) {
			logger.log("FCM disabled via FCM_ENABLED=false");
			return null;
		}

		if (!projectId || !clientEmail || !privateKey) {
			logger.warn(
				"FCM disabled: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY must be set",
			);
			return null;
		}

		const existing = getApps().find((app) => app.name === FIREBASE_APP_NAME);
		if (existing) return existing;

		logger.log(`Initializing Firebase app for project ${projectId}`);
		return initializeApp(
			{
				credential: cert({ projectId, clientEmail, privateKey }),
			},
			FIREBASE_APP_NAME,
		);
	},
};
