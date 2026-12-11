import { TanstackQueryProvider } from "@package/query";
import { Toaster } from "@package/ui";
import { createRouter, RouterProvider } from "@tanstack/react-router";
import { queryClient } from "./lib/query-client";
import { routeTree } from "./routeTree.gen";

const router = createRouter({
	routeTree,
	context: {
		queryClient,
		auth: {
			user: null,
			isPending: true,
			isError: false,
			error_code: null,
			error: null,
		},
	},
});

// Register the router instance for type safety
declare module "@tanstack/react-router" {
	interface Register {
		router: typeof router;
	}
}

export function App() {
	return (
		<TanstackQueryProvider client={queryClient}>
			<Toaster position="bottom-right" duration={2500} />
			<RouterProvider router={router} />
		</TanstackQueryProvider>
	);
}
