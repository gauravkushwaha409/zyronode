/**
 * Coalesces a burst of calls into one trailing run: each call restarts the
 * wait, and only the last scheduled task runs once the burst is quiet.
 */
export function createTrailingCoalescer(delayMs: number) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	return (task: () => void) => {
		if (timer !== undefined) clearTimeout(timer);
		timer = setTimeout(() => {
			timer = undefined;
			task();
		}, delayMs);
	};
}
