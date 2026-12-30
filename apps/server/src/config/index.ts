import { aiConfig } from "./ai.config";
import { appConfig } from "./app.config";
import { authConfig } from "./auth.config";
import { awsConfig } from "./aws.config";
import { callsConfig } from "./calls.config";
import { channelsConfig } from "./channels.config";
import { databaseConfig } from "./database.config";
import { firebaseConfig } from "./firebase.config";
import { redisConfig } from "./redis.config";
import { stripeConfig } from "./stripe.config";

export { validateEnv } from "./env.validation";
export {
	aiConfig,
	appConfig,
	authConfig,
	awsConfig,
	callsConfig,
	channelsConfig,
	databaseConfig,
	firebaseConfig,
	redisConfig,
	stripeConfig,
};

/** Every namespace, registered once by ConfigModule.forRoot in AppModule. */
export const configNamespaces = [
	aiConfig,
	appConfig,
	authConfig,
	awsConfig,
	callsConfig,
	channelsConfig,
	databaseConfig,
	firebaseConfig,
	redisConfig,
	stripeConfig,
];
