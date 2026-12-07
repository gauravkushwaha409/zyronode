import type { LimitFreezeGate } from "../../hooks/custom/use-limit-freeze-gate";
import { LimitFreezeCleanupScreen } from "./limit-freeze-cleanup-screen";
import { LimitFreezeMemberScreen } from "./limit-freeze-member-screen";

/** The Owner cleans up; every other member is asked to contact the Owner. */
export function LimitFreezeScreen({ gate }: { gate: LimitFreezeGate }) {
	return gate.isOwner ? (
		<LimitFreezeCleanupScreen gate={gate} />
	) : (
		<LimitFreezeMemberScreen gate={gate} />
	);
}
