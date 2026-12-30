import { useInvalidates } from "@package/query";
import { useEffect, useRef } from "react";
import { CONFIG } from "@/config";
import type { ChannelConnection } from "../types/channel.types";

/** The inbox and visitor lists are cached, so load them again when an import ends. */
export function useRefreshInboxAfterImport(
	organizationId: string,
	connections: ChannelConnection[] | undefined,
) {
	const { invalidateMany } = useInvalidates();
	const isRunning = connections?.some(
		({ importStatus }) => importStatus === "running",
	);
	const wasRunning = useRef(false);

	useEffect(() => {
		if (isRunning === undefined) return;
		if (wasRunning.current && !isRunning) {
			void invalidateMany([
				CONFIG.QUERY_KEY.INBOX.ALL,
				CONFIG.QUERY_KEY.VISITOR.ALL(organizationId),
			]);
		}
		wasRunning.current = isRunning;
	}, [isRunning, invalidateMany, organizationId]);
}
