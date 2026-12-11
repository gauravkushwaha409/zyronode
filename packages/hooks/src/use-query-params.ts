import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

export function useQueryParams() {
	const navigate = useNavigate();
	const search = useSearch({ strict: false }) as Record<
		string,
		string | undefined
	>;

	const set = useCallback(
		(updates: Record<string, string | undefined>) => {
			navigate({
				search: (prev: Record<string, unknown>) => {
					const next = { ...prev };
					for (const [key, val] of Object.entries(updates)) {
						if (val === undefined || val === "") {
							delete next[key];
						} else {
							next[key] = val;
						}
					}
					return next;
				},
				replace: true,
			} as never);
		},
		[navigate],
	);

	const remove = useCallback(
		(keys: string[]) => {
			const updates: Record<string, string | undefined> = {};
			for (const key of keys) {
				updates[key] = undefined;
			}
			set(updates);
		},
		[set],
	);

	return {
		value: search,
		set,
		remove,
	};
}
