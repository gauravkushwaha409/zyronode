import { registerAs } from "@nestjs/config";
import {
	DEFAULT_CALL_MAX_PARTICIPANTS,
	DEFAULT_CALL_RING_TIMEOUT_SECONDS,
} from "@package/call-signaling";
import { parseList } from "./env.util";

export const callsConfig = registerAs("calls", () => {
	const maxParticipants = Number(process.env.CALL_MAX_PARTICIPANTS);
	const ringTimeoutSeconds = Number(process.env.CALL_RING_TIMEOUT_SECONDS);
	return {
		/** Mesh cap: one RTCPeerConnection per remote peer, so at least 2. */
		maxParticipants:
			Number.isInteger(maxParticipants) && maxParticipants >= 2
				? maxParticipants
				: DEFAULT_CALL_MAX_PARTICIPANTS,
		ringTimeoutSeconds:
			Number.isInteger(ringTimeoutSeconds) && ringTimeoutSeconds > 0
				? ringTimeoutSeconds
				: DEFAULT_CALL_RING_TIMEOUT_SECONDS,
		stunUrls: parseList(process.env.STUN_URLS),
		turnUrls: parseList(process.env.TURN_URLS),
		/** Must match `static-auth-secret` in turnserver.conf. */
		turnSecret: process.env.TURN_SECRET,
	};
});
