import { type QueryKey, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

export const useSetQueryData = () => {
	const queryClient = useQueryClient();

	const setQueryData = useCallback(
		<TData, TOutput = TData>(
			queryKey: QueryKey,
			updater: TOutput | ((old: TData | undefined) => TOutput),
		) =>
			queryClient.setQueryData(
				queryKey,
				updater as Parameters<typeof queryClient.setQueryData>[1],
			),
		[queryClient],
	);

	return { setQueryData };
};
