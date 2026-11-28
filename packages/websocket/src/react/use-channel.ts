import { useContext, useEffect } from "react";
import { WebSocketContext } from "./websocket-provider.js";

export function useChannel(
	event: string,
	data?: Record<string, unknown>,
): void {
	const context = useContext(WebSocketContext);
	const client = context?.client;
	const status = context?.status;

	useEffect(() => {
		if (!client || status !== "connected") return;
		client.emit(event, { ...data });
		return () => {
			if (!client.connected) return;
			client.emit(event, { ...data, action: "leave" });
		};
	}, [client, event, data, status]);
}
