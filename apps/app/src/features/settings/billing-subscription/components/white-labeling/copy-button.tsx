import { Button, toast } from "@package/ui";

/** Copies one value; says so when the browser blocks the clipboard. */
export function CopyButton({ value, label }: { value: string; label: string }) {
	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			toast.success(`${label} copied`);
		} catch {
			toast.error("Could not copy. Select the text and copy it by hand.");
		}
	}
	return (
		<Button
			type="button"
			variant="ghost"
			size="icon-xs"
			icon="copy"
			aria-label={`Copy ${label}`}
			className="w-[34px] shrink-0"
			onClick={copy}
		/>
	);
}
