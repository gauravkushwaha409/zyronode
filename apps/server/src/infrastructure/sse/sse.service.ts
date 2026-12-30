import {
	Injectable,
	Logger,
	OnModuleDestroy,
	OnModuleInit,
} from "@nestjs/common";
import type { Response } from "express";

interface SseClient {
	id: string;
	keys: Set<string>;
	/** When set, only deliver events whose name is in this set (module scoping). */
	events?: Set<string>;
	write: (chunk: string) => void;
	/** Ends the connection. The browser then reconnects on its own. */
	close: () => void;
}

const HEARTBEAT_MS = 15_000;

@Injectable()
export class SseService implements OnModuleInit, OnModuleDestroy {
	private readonly logger = new Logger(SseService.name);
	private readonly clients = new Map<string, SseClient>();
	private heartbeatTimer: NodeJS.Timeout | null = null;
	private sequence = 0;

	onModuleInit() {
		this.heartbeatTimer = setInterval(() => {
			for (const client of this.clients.values()) {
				try {
					client.write(": ping\n\n");
				} catch {
					this.unregister(client.id);
				}
			}
		}, HEARTBEAT_MS);
	}

	/**
	 * Turns an HTTP response into an SSE stream that receives what is published
	 * to any of the keys, until the client leaves.
	 * @param events When set, only these events are delivered.
	 */
	openStream(res: Response, keys: string[], events?: Set<string>): void {
		res.setHeader("Content-Type", "text/event-stream");
		res.setHeader("Cache-Control", "no-cache, no-transform");
		res.setHeader("Connection", "keep-alive");
		res.setHeader("X-Accel-Buffering", "no");
		res.flushHeaders?.();

		const id = this.nextClientId();
		this.register({
			id,
			keys: new Set(keys),
			events,
			write: (chunk) => res.write(chunk),
			close: () => res.end(),
		});
		res.on("close", () => this.unregister(id));
	}

	private register(client: SseClient): void {
		this.clients.set(client.id, client);
		this.logger.log(
			`SSE client connected: ${client.id} (keys: ${[...client.keys].join(", ")})`,
		);
		this.sendTo(client, "connected", { clientId: client.id });
	}

	private unregister(clientId: string): void {
		if (this.clients.delete(clientId)) {
			this.logger.log(`SSE client disconnected: ${clientId}`);
		}
	}

	/**
	 * Publish an event to every connected client whose keys intersect
	 * with the target keys (e.g. ["org:<id>", "conversation:<id>"]).
	 * Instance-local: only clients connected to this server process receive it.
	 */
	async publish(keys: string[], event: string, data: unknown): Promise<void> {
		for (const client of this.clients.values()) {
			const match = keys.some((key) => client.keys.has(key));
			if (match && (!client.events || client.events.has(event))) {
				this.sendTo(client, event, data);
			}
		}
	}

	/** Close every connection that holds one of the keys. */
	disconnect(keys: string[]): void {
		for (const client of [...this.clients.values()]) {
			if (keys.some((key) => client.keys.has(key))) {
				this.unregister(client.id);
				client.close();
			}
		}
	}

	private nextClientId(): string {
		return `sse_${Date.now()}_${++this.sequence}`;
	}

	private sendTo(client: SseClient, event: string, data: unknown): void {
		try {
			client.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
		} catch (err) {
			this.logger.warn(`Failed to write to client ${client.id}: ${err}`);
			this.unregister(client.id);
		}
	}

	onModuleDestroy() {
		if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
		this.clients.clear();
	}
}
