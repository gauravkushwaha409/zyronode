import { useInvalidates } from "@package/query";
import { CONFIG } from "@/config";
import { createTrailingCoalescer } from "../../helpers/trailing-coalescer";

/** Shared by every caller, so a multi-file drop refetches usage once. */
const scheduleUsageRefresh = createTrailingCoalescer(1000);

/**
 * Refreshes billing usage (and with it the storage banner) after uploads,
 * coalescing a burst of calls into one refetch about a second after the last.
 * Never awaited, so an upload's next step does not wait on the usage read.
 */
export function useRefreshUsage() {
	const { invalidate } = useInvalidates();
	return () =>
		scheduleUsageRefresh(() => {
			void invalidate(CONFIG.QUERY_KEY.BILLING.USAGE);
		});
}
