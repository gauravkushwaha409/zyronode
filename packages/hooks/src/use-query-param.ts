import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";

export function useQueryParam(key: string) {
	const navigate = useNavigate();
	const search = useSearch({ strict: false }) as Record<
		string,
		string | undefined
	>;

	const value = search[key];
	const isSet = value !== undefined && value !== "";

	const set = useCallback(
		(val: string | undefined) => {
			navigate({
				search: (prev: Record<string, unknown>) => {
					const next = { ...prev };
					if (val === undefined || val === "") {
						delete next[key];
					} else {
						next[key] = val;
					}
					return next;
				},
				replace: true,
			} as never);
		},
		[navigate, key],
	);

	return {
		value,
		isSet,
		set,
	};
}
